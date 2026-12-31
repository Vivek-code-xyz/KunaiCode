import React, { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import axiosClient from "../utils/axiosClient";
import { updateUser, logoutUser } from "../Redux/authSlice";
import Sidebar from "../components/Sidebar.jsx";
import ThemeSelector from "../components/ThemeSelector.jsx";
import XpBadge from "../components/XpBadge.jsx";
import BrandLogo from "../components/BrandLogo.jsx";
import UserMenu from "../components/UserMenu.jsx";

// Modular Profile Components
import ProfileHeader from "../components/profile/ProfileHeader.jsx";
import ProfileStatsGrid from "../components/profile/ProfileStatsGrid.jsx";
import AboutMeCard from "../components/profile/AboutMeCard.jsx";
import EducationCard from "../components/profile/EducationCard.jsx";
import ProblemSolvingStatsCard from "../components/profile/ProblemSolvingStatsCard.jsx";
import ActivityHeatmap from "../components/profile/ActivityHeatmap.jsx";
import SubmissionChart from "../components/profile/SubmissionChart.jsx";
import RecommendedToolsCard from "../components/profile/RecommendedToolsCard.jsx";
import EditProfileModal from "../components/profile/EditProfileModal.jsx";
import { ProfileSkeleton } from "../components/ui/PageSkeletons.jsx";

import { Menu, X, Zap, Trophy, LogOut, User as UserIcon, Loader2 } from "lucide-react";

/* Shared design tokens (same as the other pages) */
const DIVIDER = "border-slate-200/70 dark:border-white/[0.07]";
const MUTED = "text-slate-500 dark:text-zinc-400";
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500/60";

const styles = `
@keyframes pf-fade { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
@keyframes pf-pop  { from { opacity: 0; transform: scale(.97) translateY(-4px); } to { opacity: 1; transform: none; } }
.pf-fade { animation: pf-fade .35s ease-out backwards; }
.pf-pop  { transform-origin: top right; animation: pf-pop .15s ease-out both; }
@media (prefers-reduced-motion: reduce) { .pf-fade, .pf-pop { animation: none; } }
`;

export default function Profile() {
    const { user, isAuthenticated } = useSelector((state) => state.auth);
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);

    const [profileData, setProfileData] = useState(null);
    const [activityData, setActivityData] = useState({
        dailyCounts: {},
        totalSubmissions: 0,
        streak: 0,
        monthlyStatusBreakdown: []
    });
    const [totalProblems, setTotalProblems] = useState({
        easy: 0,
        medium: 0,
        hard: 0,
        total: 0
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!isAuthenticated) {
            navigate("/login");
            return;
        }

        const fetchAllData = async () => {
            try {
                setLoading(true);
                // 1. Fetch user profile & basic stats
                const profilePromise = axiosClient.get("/user/profile");

                // 2. Fetch user activity (heatmap & monthly submissions)
                const activityPromise = axiosClient.get("/problem/user/activity").catch((err) => {
                    console.warn("Activity fetch error:", err);
                    return { data: { dailyCounts: {}, totalSubmissions: 0, streak: 0, monthlyStatusBreakdown: [] } };
                });

                // 3. Fetch problem totals for problem solving stats breakdown
                const problemsPromise = axiosClient.get("/problem").catch((err) => {
                    console.warn("Problem list fetch error:", err);
                    return { data: [] };
                });

                const [profileRes, activityRes, problemsRes] = await Promise.all([
                    profilePromise,
                    activityPromise,
                    problemsPromise
                ]);

                setProfileData(profileRes.data);
                if (activityRes?.data) {
                    setActivityData(activityRes.data);
                }

                if (Array.isArray(problemsRes?.data)) {
                    const probs = problemsRes.data;
                    const easy = probs.filter((p) => p.difficulty?.toLowerCase() === "easy").length;
                    const medium = probs.filter((p) => p.difficulty?.toLowerCase() === "medium").length;
                    const hard = probs.filter((p) => p.difficulty?.toLowerCase() === "hard").length;
                    setTotalProblems({
                        easy,
                        medium,
                        hard,
                        total: probs.length
                    });
                }
            } catch (err) {
                console.error("Failed to load profile dashboard data:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchAllData();
    }, [isAuthenticated, navigate]);

    const handleLogout = async () => {
        try {
            await dispatch(logoutUser()).unwrap();
            navigate("/login");
        } catch (e) {
            console.error("Logout failed:", e);
        }
    };

    const handleProfileUpdated = (updatedUser) => {
        dispatch(updateUser(updatedUser));
        setProfileData((prev) => ({
            ...prev,
            user: { ...prev.user, ...updatedUser }
        }));
    };

    if (loading) {
        return <ProfileSkeleton />;
    }

    const currentUser = profileData?.user || user || {};
    const userStats = profileData?.stats || {
        rank: 1,
        totalSubmissions: activityData?.totalSubmissions || 0,
        acceptedSubmissions: 0,
        acceptanceRate: 0,
        problemsSolved: 0,
        easySolved: 0,
        mediumSolved: 0,
        hardSolved: 0
    };

    const solvedStats = {
        easy: userStats.easySolved || 0,
        medium: userStats.mediumSolved || 0,
        hard: userStats.hardSolved || 0,
        total: userStats.problemsSolved || 0
    };

    const menuItem =
        "w-full flex items-center gap-2.5 px-4 py-2 text-left text-sm text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors";

    return (
        <>
            <style>{styles}</style>

                <main className="flex-1 overflow-y-auto px-4 sm:px-8 py-8">
                    <div className="pf-fade max-w-7xl mx-auto space-y-6">
                        {/* 1. Profile header */}
                        <ProfileHeader
                            user={currentUser}
                            stats={userStats}
                            onOpenEditModal={() => setIsEditModalOpen(true)}
                        />

                        {/* 2. Top metric cards */}
                        <ProfileStatsGrid
                            stats={userStats}
                            user={currentUser}
                            totalProblems={totalProblems}
                        />

                        {/* 3. Two-column dashboard */}
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
                            <div className="lg:col-span-1 space-y-6">
                                <ProblemSolvingStatsCard
                                    solvedStats={solvedStats}
                                    totalProblems={totalProblems}
                                />

                                <AboutMeCard
                                    user={currentUser}
                                    onOpenEditModal={() => setIsEditModalOpen(true)}
                                />

                                <EducationCard
                                    education={currentUser.education}
                                    onOpenEditModal={() => setIsEditModalOpen(true)}
                                />
                            </div>

                            <div className="lg:col-span-2 space-y-6">
                                <ActivityHeatmap
                                    dailyCounts={activityData?.dailyCounts || {}}
                                    streak={activityData?.streak || 0}
                                />

                                <SubmissionChart
                                    monthlyBreakdown={activityData?.monthlyStatusBreakdown || []}
                                />

                                <RecommendedToolsCard />
                            </div>
                        </div>
                    </div>
                </main>

            {/* Edit profile modal */}
            <EditProfileModal
                isOpen={isEditModalOpen}
                onClose={() => setIsEditModalOpen(false)}
                userData={currentUser}
                onProfileUpdated={handleProfileUpdated}
            />
        </>
    );
}