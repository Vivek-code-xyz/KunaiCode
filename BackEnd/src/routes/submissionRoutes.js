import express from "express";
import VarifyTokenMW from "../middleware/validateToken.js";
import {
  getUserSubmissionsHistory,
  getSubmissionDetails,
} from "../Controllers/submissionsHistoryController.js";

export const submissionsRouter = express.Router();

submissionsRouter.get("/", VarifyTokenMW, getUserSubmissionsHistory);
submissionsRouter.get("/:id", VarifyTokenMW, getSubmissionDetails);
