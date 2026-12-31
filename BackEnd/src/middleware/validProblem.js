export const validateProblem = (req, res, next) => {
    let missing;
    const keys = [
        'title',
        'description',
        'difficulty',
        'tags',
        'visibleTestCases',
        'hiddenTestCases',
        'startCode',
        'referenceCode'
    ];
    try {
        missing = keys.filter(ele => req.body[ele] == null);

        if (missing.length > 0) {
            return res.status(400).json({ error: "Missing values: " + missing.join(", ") });
        }

        // Validate tags
        const rawTags = req.body.tags;
        let parsedTags = [];
        if (Array.isArray(rawTags)) {
            parsedTags = rawTags.map(t => String(t).trim()).filter(Boolean);
        } else if (typeof rawTags === 'string') {
            parsedTags = rawTags.split(',').map(t => t.trim()).filter(Boolean);
        }

        if (parsedTags.length < 1 || parsedTags.length > 5) {
            return res.status(400).json({ error: "Problem must contain between 1 and 5 tags" });
        }

        next();
    } catch (e) {
        res.status(400).json({ error: "Validation error: " + e.message });
    }
};