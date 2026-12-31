import { User } from '../models/user.js';
import { Submission } from '../models/submission.js';
import { uploadBufferToCloudinary } from '../config/cloudinary.js';
import { dedupeSolvedDocs, getUniqueSolvedMap } from '../utils/solvedProblems.js';

/**
 * GET /user/profile
 * Retrieves complete user profile and problem-solving metrics.
 */
export async function getProfile(req, res) {
    try {
        const userId = req.result._id;

        const user = await User.findById(userId)
            .select('-password -verificationCode -verificationCodeExpires')
            .populate('problemSolved', 'title difficulty tags');

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const totalSubmissions = await Submission.countDocuments({ userId });
        const acceptedSubmissions = await Submission.countDocuments({ userId, status: 'accepted' });

        const solvedList = dedupeSolvedDocs(user.problemSolved || []);
        const easySolved = solvedList.filter((p) => p.difficulty === 'easy').length;
        const mediumSolved = solvedList.filter((p) => p.difficulty === 'medium').length;
        const hardSolved = solvedList.filter((p) => p.difficulty === 'hard').length;

        // Calculate user global ranking by XP
        const higherXpUsers = await User.countDocuments({ xp: { $gt: user.xp || 0 } });
        const rank = higherXpUsers + 1;

        res.status(200).json({
            user: {
                _id: user._id,
                firstName: user.firstName,
                lastName: user.lastName || "",
                emailId: user.emailId,
                username: user.username || null,
                bio: user.bio || "",
                avatar: user.avatar || "",
                banner: user.banner || "",
                location: user.location || "India",
                githubUrl: user.githubUrl || "",
                websiteUrl: user.websiteUrl || "",
                education: user.education || {
                    degree: "",
                    institution: "",
                    fieldOfStudy: "",
                    startYear: "",
                    endYear: ""
                },
                customTags: user.customTags || [],
                role: user.role,
                xp: user.xp || 0,
                isVerified: user.isVerified,
                createdAt: user.createdAt
            },
            stats: {
                totalSolved: solvedList.length,
                problemsSolved: solvedList.length,
                easySolved,
                mediumSolved,
                hardSolved,
                totalSubmissions,
                acceptedSubmissions,
                acceptanceRate: totalSubmissions > 0 ? Number(((acceptedSubmissions / totalSubmissions) * 100).toFixed(1)) : 0,
                rank
            }
        });

    } catch (e) {
        console.error("Get Profile Error:", e);
        res.status(500).json({ message: e.message || "Failed to retrieve profile" });
    }
}

/**
 * PATCH /user/profile
 * Updates username, bio, firstName, lastName, location, githubUrl, websiteUrl, education, and customTags.
 */
export async function updateProfile(req, res) {
    try {
        const userId = req.result._id;
        const {
            username,
            bio,
            firstName,
            lastName,
            location,
            githubUrl,
            websiteUrl,
            banner,
            education,
            customTags
        } = req.body;

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Validate and update username
        if (username !== undefined) {
            const trimmedUsername = username.trim();
            if (trimmedUsername.length < 3 || trimmedUsername.length > 25) {
                return res.status(400).json({ message: "Username must be between 3 and 25 characters" });
            }

            if (!/^[a-zA-Z0-9_]+$/.test(trimmedUsername)) {
                return res.status(400).json({ message: "Username can only contain letters, numbers, and underscores" });
            }

            // Check if username is taken by another user (case-insensitive)
            const existing = await User.findOne({
                username: { $regex: new RegExp(`^${trimmedUsername}$`, 'i') },
                _id: { $ne: userId }
            });

            if (existing) {
                return res.status(400).json({ message: "Username is already taken. Please choose another." });
            }

            user.username = trimmedUsername;
        }

        // Validate and update bio
        if (bio !== undefined) {
            if (bio.length > 250) {
                return res.status(400).json({ message: "Bio cannot exceed 250 characters" });
            }
            user.bio = bio.trim();
        }

        // Update names if provided
        if (firstName) {
            if (firstName.trim().length < 2) {
                return res.status(400).json({ message: "First name must be at least 2 characters" });
            }
            user.firstName = firstName.trim();
        }

        if (lastName !== undefined) {
            user.lastName = lastName.trim();
        }

        // Additional profile fields
        if (location !== undefined) {
            user.location = location.trim();
        }

        if (githubUrl !== undefined) {
            user.githubUrl = githubUrl.trim();
        }

        if (websiteUrl !== undefined) {
            user.websiteUrl = websiteUrl.trim();
        }

        if (banner !== undefined) {
            user.banner = banner.trim();
        }

        if (education !== undefined) {
            user.education = {
                ...user.education,
                ...education
            };
        }

        if (Array.isArray(customTags)) {
            user.customTags = customTags.map(t => String(t).trim()).filter(Boolean);
        }

        await user.save();

        res.status(200).json({
            message: "Profile updated successfully",
            user: {
                _id: user._id,
                firstName: user.firstName,
                lastName: user.lastName,
                emailId: user.emailId,
                username: user.username,
                bio: user.bio,
                avatar: user.avatar,
                banner: user.banner,
                location: user.location,
                githubUrl: user.githubUrl,
                websiteUrl: user.websiteUrl,
                education: user.education,
                customTags: user.customTags,
                role: user.role,
                xp: user.xp,
                isVerified: user.isVerified
            }
        });

    } catch (e) {
        console.error("Update Profile Error:", e);
        res.status(500).json({ message: e.message || "Failed to update profile" });
    }
}

/**
 * POST /user/profile/avatar
 * Uploads an avatar image to Cloudinary and saves URL to user document.
 */
export async function uploadAvatar(req, res) {
    try {
        const userId = req.result._id;

        if (!req.file) {
            return res.status(400).json({ message: "No image file provided" });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Upload buffer to Cloudinary
        const uploadResult = await uploadBufferToCloudinary(req.file.buffer, {
            public_id: `avatar_${userId}_${Date.now()}`
        });

        user.avatar = uploadResult.secure_url;
        await user.save();

        res.status(200).json({
            message: "Avatar uploaded successfully",
            avatarUrl: uploadResult.secure_url
        });

    } catch (e) {
        console.error("Upload Avatar Error:", e);
        res.status(500).json({ message: e.message || "Failed to upload avatar" });
    }
}

/**
 * POST /user/profile/banner
 * Uploads a banner image to Cloudinary and saves URL to user document.
 */
export async function uploadBanner(req, res) {
    try {
        const userId = req.result._id;

        if (!req.file) {
            return res.status(400).json({ message: "No image file provided" });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        const uploadResult = await uploadBufferToCloudinary(req.file.buffer, {
            public_id: `banner_${userId}_${Date.now()}`,
            folder: 'kunaicode/banners',
            transformation: [
                { width: 1200, height: 400, crop: 'fill' }
            ]
        });

        user.banner = uploadResult.secure_url;
        await user.save();

        res.status(200).json({
            message: "Banner uploaded successfully",
            bannerUrl: uploadResult.secure_url
        });

    } catch (e) {
        console.error("Upload Banner Error:", e);
        res.status(500).json({ message: e.message || "Failed to upload banner" });
    }
}

/**
 * GET /user/leaderboard
 * Returns top users ranked by XP, problem counts, and caller ranking.
 */
export async function getLeaderboard(req, res) {
    try {
        const callerId = req.result?._id;

        // Fetch top 50 users sorted primarily by XP descending, secondarily by problemSolved count descending
        const users = await User.find({})
            .select('firstName lastName username avatar xp problemSolved createdAt isVerified')
            .sort({ xp: -1, createdAt: 1 })
            .limit(50);

        const caller = callerId ? await User.findById(callerId) : null;
        const solvedMap = await getUniqueSolvedMap(caller ? [...users, caller] : users);

        const leaderboard = users.map((u, index) => ({
            rank: index + 1,
            _id: u._id,
            username: u.username || null,
            firstName: u.firstName,
            lastName: u.lastName || "",
            avatar: u.avatar || "",
            xp: u.xp || 0,
            problemsSolvedCount: solvedMap.get(u._id.toString())?.size || 0,
            createdAt: u.createdAt
        }));

        let userRank = null;
        if (caller) {
            const higherCount = await User.countDocuments({ xp: { $gt: caller.xp || 0 } });
            userRank = {
                rank: higherCount + 1,
                _id: caller._id,
                username: caller.username || null,
                firstName: caller.firstName,
                lastName: caller.lastName || "",
                avatar: caller.avatar || "",
                xp: caller.xp || 0,
                problemsSolvedCount: solvedMap.get(caller._id.toString())?.size || 0
            };
        }

        res.status(200).json({
            leaderboard,
            userRank
        });

    } catch (e) {
        console.error("Get Leaderboard Error:", e);
        res.status(500).json({ message: e.message || "Failed to retrieve leaderboard" });
    }
}

