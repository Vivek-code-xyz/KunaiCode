import express from 'express';
import { deleteProfile } from '../Controllers/userAuthControll.js';
import { getLeaderboard } from '../Controllers/profileController.js';
import VarifyTokenMW from '../middleware/validateToken.js';

export const authRouter = express.Router();

// Authenticated session & user routes (Clerk-backed)
authRouter.delete('/profile', VarifyTokenMW, deleteProfile);
authRouter.get('/leaderboard', VarifyTokenMW, getLeaderboard);

// Check active session & return MongoDB user profile
authRouter.get('/check', VarifyTokenMW, (req, res) => {
  res.status(200).json({
    message: 'Authenticated session active',
    user: {
      _id: req.result._id,
      firstName: req.result.firstName,
      lastName: req.result.lastName || '',
      emailId: req.result.emailId,
      username: req.result.username || null,
      role: req.result.role,
      avatar: req.result.avatar || '',
      bio: req.result.bio || '',
      xp: req.result.xp ?? 100,
      isVerified: req.result.isVerified,
    },
    requiresUsername: !req.result.username,
  });
});
