import express from 'express';
import { getAdminAnalytics } from '../Controllers/adminAnalyticsController.js';
import VarifyTokenMW from '../middleware/validateToken.js';

export const adminRouter = express.Router();

adminRouter.get('/analytics', VarifyTokenMW, getAdminAnalytics);
