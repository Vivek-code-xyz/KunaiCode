import express from 'express';
import {
    createProblem,
    updateProblem,
    deleteProblem,
    readProblemById,
    readAllProblem,
    getPublicFeaturedProblems,
    readSolvedProblem,
    submittedProblem,
    getUserActivity,
    setDailyChallenge
} from '../Controllers/problemControll.js';
import { getProblemNote, saveProblemNote } from '../Controllers/notesController.js';
import { getUnlockStatus, unlockProblemFeature } from '../Controllers/unlockController.js';
import { validateProblem } from '../middleware/validProblem.js';
import VarifyTokenMW from '../middleware/validateToken.js';

export const problemRouter = express.Router();

// Public featured problems for landing page (no auth required)
problemRouter.get("/public/featured", getPublicFeaturedProblems);

// Problem Creation
problemRouter.post("/create", VarifyTokenMW, validateProblem, createProblem);

// User Problem Stats & Activity
problemRouter.get("/user/solved", VarifyTokenMW, readSolvedProblem);
problemRouter.get("/user/activity", VarifyTokenMW, getUserActivity);

// Problem Notes Persistence
problemRouter.get("/:id/notes", VarifyTokenMW, getProblemNote);
problemRouter.put("/:id/notes", VarifyTokenMW, saveProblemNote);

// Feature Unlocks & XP Gating
problemRouter.get("/:id/unlock-status", VarifyTokenMW, getUnlockStatus);
problemRouter.post("/:id/unlock", VarifyTokenMW, unlockProblemFeature);

// Problem Details & Listings
problemRouter.get("/submissions/:pid", VarifyTokenMW, submittedProblem);
problemRouter.get("/:id", VarifyTokenMW, readProblemById);
problemRouter.get("/", VarifyTokenMW, readAllProblem);

// Problem Updates & Deletions
problemRouter.put("/daily/:id", VarifyTokenMW, setDailyChallenge);
problemRouter.put("/update/:id", VarifyTokenMW, updateProblem);
problemRouter.delete("/delete/:id", VarifyTokenMW, deleteProblem);