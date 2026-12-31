import { ProblemNote } from '../models/problemNote.js';

/**
 * GET /problem/:id/notes
 * Retrieves the persistent note for the authenticated user and problem.
 */
export async function getProblemNote(req, res) {
    try {
        const userId = req.result._id;
        const problemId = req.params.id;

        const note = await ProblemNote.findOne({ userId, problemId });

        res.status(200).json({
            content: note ? note.content : "",
            updatedAt: note ? note.updatedAt : null
        });
    } catch (e) {
        console.error("Get Problem Note Error:", e);
        res.status(500).json({ message: e.message || "Failed to retrieve note" });
    }
}

/**
 * PUT /problem/:id/notes
 * Upserts the persistent note for the authenticated user and problem.
 */
export async function saveProblemNote(req, res) {
    try {
        const userId = req.result._id;
        const problemId = req.params.id;
        const content = typeof req.body.content === 'string' ? req.body.content : "";

        const note = await ProblemNote.findOneAndUpdate(
            { userId, problemId },
            { content },
            { upsert: true, new: true, setDefaultsOnInsert: true }
        );

        res.status(200).json({
            message: "Note saved successfully",
            content: note.content,
            updatedAt: note.updatedAt
        });
    } catch (e) {
        console.error("Save Problem Note Error:", e);
        res.status(500).json({ message: e.message || "Failed to save note" });
    }
}
