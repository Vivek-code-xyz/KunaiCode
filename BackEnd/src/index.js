import dotenv from 'dotenv';
dotenv.config();

import dns from 'node:dns';
try {
  dns.setDefaultResultOrder('ipv4first');
} catch (e) {}

import http from 'http';
import express from 'express';
import main from './config/db.js';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import { authRouter } from './routes/userAuth.js';
import { profileRouter } from './routes/profileRouter.js';
import { problemRouter } from './routes/problemSet.js';
import { submitRouter } from './routes/submitProb.js';
import { AiRouter } from './routes/AiRouter.js';
import { discussionRouter } from './routes/discussionRouter.js';
import { submissionsRouter } from './routes/submissionRoutes.js';
import { tagRouter } from './routes/tagRoutes.js';
import { adminRouter } from './routes/adminRoutes.js';
import { seedDefaultTags } from './utils/tagSeeder.js';
import { initSocketServer } from './config/socket.js';

const app = express();
app.set('trust proxy', 1);
const server = http.createServer(app);

// Initialize real-time Socket.IO server
initSocketServer(server);

const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  ...(process.env.FRONTEND_URL
    ? process.env.FRONTEND_URL.split(',').map((u) => u.trim().replace(/\/$/, ''))
    : []),
].filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
    exposedHeaders: ['X-Current-Xp'],
  })
);
app.use(express.json());
app.use(cookieParser());

// Health check endpoint for Render / uptime monitors
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'kunaicode-backend',
    uptime: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    judgeProvider: 'onlinecompiler.io',
  });
});

app.use('/user/profile', profileRouter);
app.use('/user', authRouter);
app.use('/problem', problemRouter);
app.use('/submit', submitRouter);
app.use('/submissions', submissionsRouter);
app.use('/tags', tagRouter);
app.use('/admin', adminRouter);
app.use('/ai', AiRouter);
app.use('/discussions', discussionRouter);


const InitialiseConnection = async () => {
  try {
    // 1. Connect primary MongoDB database
    await main();
    console.log('MongoDB Connected Successfully');

    // Seed default algorithmic tags if empty
    await seedDefaultTags();

    // 2. Start listening on HTTP & WebSocket server
    const port = process.env.PORT || 5050;
    server.listen(port, () => {
      console.log('BackEnd server & Socket.IO listening at Port ' + port);
    });
  } catch (e) {
    console.error('Fatal database connection error:', e.message);
  }
};

InitialiseConnection();
