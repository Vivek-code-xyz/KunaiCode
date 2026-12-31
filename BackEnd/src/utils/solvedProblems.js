import mongoose from "mongoose";
import { Submission } from "../models/submission.js";

/**
 * Single source of truth for unique solved problems per user.
 * Combines distinct accepted Submission.problemId values with any unique
 * legacy user.problemSolved entries so duplicate solves never inflate counts.
 */
export async function getUniqueSolvedMap(users = []) {
  const userIds = users
    .map((u) => u?._id)
    .filter(Boolean)
    .map((id) => new mongoose.Types.ObjectId(id));

  const solvedMap = new Map();
  for (const u of users) {
    if (!u?._id) continue;
    const set = new Set(
      (u.problemSolved || [])
        .map((p) => (p?._id || p)?.toString())
        .filter(Boolean)
    );
    solvedMap.set(u._id.toString(), set);
  }

  if (userIds.length > 0 && Submission.db?.readyState === 1) {
    const agg = await Submission.aggregate([
      { $match: { userId: { $in: userIds }, status: "accepted" } },
      { $group: { _id: "$userId", problemIds: { $addToSet: "$problemId" } } },
    ]);
    for (const row of agg) {
      const key = row._id.toString();
      const set = solvedMap.get(key) || new Set();
      for (const pid of row.problemIds || []) {
        if (pid) set.add(pid.toString());
      }
      solvedMap.set(key, set);
    }
  }

  return solvedMap;
}

export function dedupeSolvedDocs(list = []) {
  const seen = new Set();
  const result = [];
  for (const item of list || []) {
    if (!item) continue;
    const id = (item._id || item).toString();
    if (seen.has(id)) continue;
    seen.add(id);
    result.push(item);
  }
  return result;
}
