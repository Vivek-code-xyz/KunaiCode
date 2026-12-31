import { Problem } from '../models/problem.js'
import { judgeBatchSubmission } from '../utils/judgeClient.js'
import { User } from '../models/user.js'
import { Submission } from '../models/submission.js'
import { sanitizeProblemPayload } from '../utils/codeSanitizer.js'
import { generateStartCodeForProblem } from '../utils/stubGenerator.js'
import { dedupeSolvedDocs } from '../utils/solvedProblems.js'


async function computeMissingOutputs(cleanBody) {
    if (cleanBody.kind !== 'function' || !cleanBody.referenceCode?.length) return;
    const vis = cleanBody.visibleTestCases || [];
    const hid = cleanBody.hiddenTestCases || [];
    const combined = [...vis, ...hid];
    const needsCompute = combined.some(tc => tc.output === undefined || tc.output === null || tc.output === '');
    if (!needsCompute) return;

    const ref = cleanBody.referenceCode[0];
    const res = await judgeBatchSubmission({
        language: ref.language,
        code: ref.completeCode,
        testCases: combined.map(tc => ({ input: tc.input, expectedOutput: null })),
        options: { stopOnFirstFailure: false },
        kind: 'function',
        signature: cleanBody.signature,
        compare: cleanBody.compare,
    });

    if (res.status === 'Compile Error' || res.status === 'System Error') {
        throw new Error(`Reference failed while computing outputs (${ref.language}): ${res.compileOutput || res.message}`);
    }

    combined.forEach((tc, idx) => {
        const computed = res.testCases?.[idx];
        if (computed && (tc.output === undefined || tc.output === null || tc.output === '')) {
            tc.output = computed.actualOutput;
        }
    });
}

async function resolveProblemNumber(rawNum, excludeId = null) {
    const dbReady = Problem.db?.readyState === 1;
    if (rawNum !== undefined && rawNum !== null && String(rawNum).trim() !== '') {
        const num = Number(rawNum);
        if (!Number.isInteger(num) || num < 1) {
            throw new Error('Problem number must be a positive integer');
        }
        if (dbReady) {
            const query = excludeId ? { problemNumber: num, _id: { $ne: excludeId } } : { problemNumber: num };
            const existing = await Problem.findOne(query).select('_id');
            if (existing) {
                throw new Error(`Problem number #${num} is already in use`);
            }
        }
        return num;
    }
    if (excludeId) return undefined;
    if (!dbReady) return 1;
    const highest = await Problem.findOne({ problemNumber: { $ne: null } })
        .sort({ problemNumber: -1 })
        .select('problemNumber');
    return (highest?.problemNumber || 0) + 1;
}

export const createProblem =  async (req,res)=>{

    if (req.result.role !== "admin") 
        return res.status(403).json({error: "Permission denied"});

    const cleanBody = sanitizeProblemPayload(req.body);
    const {title,description,difficulty,
        tags,visibleTestCases,hiddenTestCases,
        startCode,referenceCode} = cleanBody;

    try{
        await computeMissingOutputs(cleanBody);
        let testCount = 0;
        let passedCount = 0;

        const isFunction = cleanBody.kind === 'function';
        const allTestCases = [...visibleTestCases, ...hiddenTestCases].map(tc => ({
            input: isFunction ? tc.input : (tc.input || ''),
            expectedOutput: isFunction ? tc.output : (tc.output || ''),
        }));

        for(const {language,completeCode} of referenceCode){
            const batchResult = await judgeBatchSubmission({
                language,
                code: completeCode,
                testCases: allTestCases,
                options: { stopOnFirstFailure: true },
                kind: cleanBody.kind || 'stdio',
                signature: cleanBody.signature,
                compare: cleanBody.compare,
            });

            console.log(`Reference check (${language}):`, batchResult.status);

            if(batchResult.status !== 'Accepted'){
                const failedCase = batchResult.testCases?.find(tc => tc.status !== 'Accepted');
                const errorDetail =
                    batchResult.compileOutput ||
                    failedCase?.error ||
                    batchResult.message ||
                    batchResult.status;
                throw new Error(`Reference Failed in ${language} - Test failed: ${batchResult.status}. Details: ${errorDetail}`);
            }

            passedCount += batchResult.summary?.passed || allTestCases.length;
            testCount += allTestCases.length;
        }

        console.log(`All ${testCount} tests passed for reference code`)
        if (isFunction && (!cleanBody.startCode || cleanBody.startCode.length === 0)) {
            cleanBody.startCode = generateStartCodeForProblem(cleanBody.signature);
        }
        cleanBody.problemNumber = await resolveProblemNumber(cleanBody.problemNumber);
        if (/^\d{4}-\d{2}-\d{2}$/.test(cleanBody.dailyChallengeDate || '')) {
            await Problem.updateMany(
                { dailyChallengeDate: cleanBody.dailyChallengeDate },
                { $set: { dailyChallengeDate: null } }
            );
        } else {
            cleanBody.dailyChallengeDate = null;
        }
        await Problem.create({...cleanBody,problemCreater:req.result._id})
        

        res.status(201).json({
            message: "Problem created successfully",
            testsPassed: passedCount,
            totalTests: testCount
        })



    }catch(e){
        console.error("createProblem Error:", e.message)
        res.status(400).json({error: e.message})
    }

}

export const updateProblem = async(req,res)=>{
    if (req.result.role !== "admin") 
        return res.status(403).json({error: "Permission denied"});

    const {id} = req.params
    
    try{ 

        if(!id){
            return res.status(400).json({error: "Id is missing"})
        }

        const prob = await Problem.findById(id)

        if(!prob){
            return res.status(404).json({error: "Problem Not Found"})
        }

        const cleanBody = sanitizeProblemPayload(req.body);
        await computeMissingOutputs(cleanBody);
        const {title,description,difficulty,
        tags,visibleTestCases,hiddenTestCases,
        startCode,referenceCode} = cleanBody;

        let testCount = 0;
        let passedCount = 0;

        const isFunction = cleanBody.kind === 'function';
        const normalizeCases = (list) =>
            (Array.isArray(list) ? list : []).map((tc) => ({
                input: tc?.input ?? '',
                output: tc?.output ?? '',
            }));
        const testCasesChanged =
            JSON.stringify(normalizeCases(prob.visibleTestCases)) !== JSON.stringify(normalizeCases(visibleTestCases)) ||
            JSON.stringify(normalizeCases(prob.hiddenTestCases)) !== JSON.stringify(normalizeCases(hiddenTestCases));

        const refsToVerify = testCasesChanged
            ? referenceCode
            : (referenceCode || []).filter(({ language, completeCode }) => {
                  const prev = (prob.referenceCode || []).find(
                      (rc) => rc.language?.toLowerCase() === language?.toLowerCase()
                  );
                  return !prev || (prev.completeCode || '').trim() !== (completeCode || '').trim();
              });

        let skippedJudge = false;
        if (refsToVerify.length === 0) {
            skippedJudge = true;
            console.log('UpdateProblem: test cases and reference solutions unchanged, skipping judge verification.');
        } else {
            const allTestCases = [...visibleTestCases, ...hiddenTestCases].map(tc => ({
                input: isFunction ? tc.input : (tc.input || ''),
                expectedOutput: isFunction ? tc.output : (tc.output || ''),
            }));

            for(const {language,completeCode} of refsToVerify){
                const batchResult = await judgeBatchSubmission({
                    language,
                    code: completeCode,
                    testCases: allTestCases,
                    options: { stopOnFirstFailure: true },
                    kind: cleanBody.kind || 'stdio',
                    signature: cleanBody.signature,
                    compare: cleanBody.compare,
                });

                console.log(`Reference check (${language}):`, batchResult.status);

                if(batchResult.status !== 'Accepted'){
                    const failedCase = batchResult.testCases?.find(tc => tc.status !== 'Accepted');
                    const errorDetail =
                        batchResult.compileOutput ||
                        failedCase?.error ||
                        batchResult.message ||
                        batchResult.status;
                    throw new Error(`Reference Failed in ${language} - Test failed: ${batchResult.status}. Details: ${errorDetail}`);
                }

                passedCount += batchResult.summary?.passed || allTestCases.length;
                testCount += allTestCases.length;
            }

            console.log(`All ${testCount} tests passed for reference code`)
        }
        if (isFunction && (!cleanBody.startCode || cleanBody.startCode.length === 0)) {
            cleanBody.startCode = generateStartCodeForProblem(cleanBody.signature);
        }
        const resolvedNum = await resolveProblemNumber(cleanBody.problemNumber, id);
        if (resolvedNum !== undefined) {
            cleanBody.problemNumber = resolvedNum;
        } else {
            delete cleanBody.problemNumber;
        }
        if (/^\d{4}-\d{2}-\d{2}$/.test(cleanBody.dailyChallengeDate || '')) {
            await Problem.updateMany(
                { dailyChallengeDate: cleanBody.dailyChallengeDate, _id: { $ne: id } },
                { $set: { dailyChallengeDate: null } }
            );
        } else if (cleanBody.dailyChallengeDate === null || cleanBody.dailyChallengeDate === '') {
            cleanBody.dailyChallengeDate = null;
        }
        const updatedProb = await Problem.findByIdAndUpdate(id,{...cleanBody},{runValidators:true,new:true})
        res.status(200).json({
            message: "Problem updated successfully",
            testsPassed: passedCount,
            totalTests: testCount,
            skippedJudge,
            problem: updatedProb
        })


        


    }catch(e){
        console.error("updateProblem Error:", e.message)
        res.status(400).json({error: e.message})
    }
}


export const deleteProblem = async(req,res)=>{
    if (req.result.role !== "admin") 
        return res.status(403).json({error: "Permission denied"});

    const {id} = req.params

    try{
        if(!id){
            return res.status(400).send("Id is missing")
        }

       const deletedProb = await Problem.findByIdAndDelete(id)

       if(!deletedProb) return res.status(404).send("Problem not found")

        res.status(200).send("Problem Deleted Successfully!")

    }
    catch(e){
         res.status(401).send("Error : "+e.message)
    }
}


//get requests

export const readProblemById = async (req,res)=>{
    const {id} = req.params
    try{
        if(!id){
            return res.status(400).send("Id is missing")
        }

        let prob = /^\d+$/.test(String(id))
            ? await Problem.findOne({ problemNumber: Number(id) })
            : await Problem.findById(id)

        if(!prob){
            return res.status(404).send("Problem Not Found")
        }

        prob = prob.toObject ? prob.toObject() : prob;

        // Map any legacy field names to the new camelCase ones
        if (prob.VideoUrl && !prob.videoUrl) {
            prob.videoUrl = prob.VideoUrl;
        }
        if (prob.videoDescprition && !prob.videoDescription) {
            prob.videoDescription = prob.videoDescprition;
        }

        // Gating for reference solutions and video editorial based on unlock status
        if (req.result && req.result.role !== 'admin') {
            const unlockedRecord = req.result.unlockedProblems?.find(
                (p) => p.problemId?.toString() === id.toString()
            );
            const hasUnlockedSolution = Boolean(unlockedRecord?.unlockedSolution);
            const hasUnlockedEditorial = Boolean(unlockedRecord?.unlockedEditorial);

            if (!hasUnlockedSolution) {
                prob.referenceCode = [];
            }
            if (!hasUnlockedEditorial) {
                prob.videoUrl = null;
                prob.videoDescription = null;
                prob.editorialContent = '';
                prob.editorialLinks = [];
            }
            prob.isSolutionUnlocked = hasUnlockedSolution;
            prob.isEditorialUnlocked = hasUnlockedEditorial;
        } else if (req.result && req.result.role === 'admin') {
            prob.isSolutionUnlocked = true;
            prob.isEditorialUnlocked = true;
        }

        if (prob.kind === 'function' && prob.signature) {
            const generatedStubs = generateStartCodeForProblem(prob.signature);
            const existingLangs = new Set((prob.startCode || []).map(sc => sc.language));
            const merged = [...(prob.startCode || [])];
            for (const stub of generatedStubs) {
                if (!existingLangs.has(stub.language)) {
                    merged.push(stub);
                } else {
                    const idx = merged.findIndex(sc => sc.language === stub.language);
                    if (!merged[idx].initialCode || merged[idx].initialCode.trim() === '') {
                        merged[idx].initialCode = stub.initialCode;
                    }
                }
            }
            prob.startCode = merged;
        }

        res.status(200).send(prob);

    }catch(e){
         res.status(401).send("Error : "+e.message)
    }
}

export const getPublicFeaturedProblems = async (req, res) => {
    try {
        const sampled = await Problem.aggregate([
            { $sample: { size: 4 } },
            { $project: { _id: 1, problemNumber: 1, title: 1, difficulty: 1 } }
        ]);

        if (!sampled.length) {
            return res.status(200).json([]);
        }

        const ids = sampled.map((p) => p._id);
        const stats = await Submission.aggregate([
            { $match: { problemId: { $in: ids } } },
            {
                $group: {
                    _id: "$problemId",
                    total: { $sum: 1 },
                    accepted: { $sum: { $cond: [{ $eq: ["$status", "accepted"] }, 1, 0] } }
                }
            }
        ]);
        const statMap = new Map(stats.map((s) => [s._id.toString(), s]));

        const result = sampled.map((p, idx) => {
            const st = statMap.get(p._id.toString());
            const pct = st && st.total > 0 ? Math.round((st.accepted / st.total) * 100) : 0;
            return {
                _id: p._id,
                problemNumber: p.problemNumber ?? idx + 1,
                title: p.title,
                difficulty: p.difficulty || "easy",
                acceptance: st && st.total > 0 ? `${pct}%` : "0%",
            };
        });

        return res.status(200).json(result);
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
};

export const readAllProblem = async (req, res) => {
    try {
        const probs = await Problem.find({})
            .select('_id problemNumber title difficulty tags dailyChallengeDate')
            .sort({ problemNumber: 1, createdAt: 1 });
        res.status(200).json(probs);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
};

export const setDailyChallenge = async (req, res) => {
    if (req.result.role !== 'admin') {
        return res.status(403).json({ error: 'Permission denied' });
    }
    const { id } = req.params;
    const { date } = req.body || {};
    try {
        const nextDate = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null;
        if (nextDate) {
            await Problem.updateMany(
                { dailyChallengeDate: nextDate, _id: { $ne: id } },
                { $set: { dailyChallengeDate: null } }
            );
        }
        const updated = await Problem.findByIdAndUpdate(
            id,
            { $set: { dailyChallengeDate: nextDate } },
            { new: true }
        ).select('_id title difficulty tags dailyChallengeDate');
        if (!updated) {
            return res.status(404).json({ error: 'Problem not found' });
        }
        res.status(200).json({ message: 'Daily challenge updated', problem: updated });
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
};

export const readSolvedProblem = async(req,res)=>{
    try{
        const userid =  req.result._id
        const user = await User.findById(userid).populate({
            path:'problemSolved',
            select:"_id problemNumber title difficulty tags"
        })

        res.status(200).send(dedupeSolvedDocs(user.problemSolved))
    }
    catch(e){
        res.status(401).send("Error : "+e.message)
    }
}

export const submittedProblem = async (req, res) => {
    try {
        const problemId = req.params.pid;
        const userId = req.result._id;

        const result = await Submission.find({ userId, problemId });
        return res.status(200).json(result);
    } catch (e) {
        res.status(500).json({ error: e.message });
    }
};

export const getUserActivity = async (req, res) => {
    try {
        const userId = req.result._id;
        const submissions = await Submission.find({ userId }).select('createdAt status').sort({ createdAt: -1 });

        const activeDatesSet = new Set();
        const dailyCounts = {};
        const monthlyStatusBreakdown = {};

        submissions.forEach((sub) => {
            const date = new Date(sub.createdAt);
            const dateStr = date.toISOString().split('T')[0];
            activeDatesSet.add(dateStr);
            dailyCounts[dateStr] = (dailyCounts[dateStr] || 0) + 1;

            const monthName = date.toLocaleString('default', { month: 'short' });
            const monthYear = `${monthName} ${date.getFullYear()}`;
            if (!monthlyStatusBreakdown[monthYear]) {
                monthlyStatusBreakdown[monthYear] = {
                    month: monthName,
                    year: date.getFullYear(),
                    accepted: 0,
                    wrong: 0,
                    tle: 0,
                    other: 0,
                    total: 0
                };
            }
            const statusLower = (sub.status || '').toLowerCase();
            if (statusLower === 'accepted') {
                monthlyStatusBreakdown[monthYear].accepted += 1;
            } else if (statusLower === 'wrong' || statusLower.includes('wrong')) {
                monthlyStatusBreakdown[monthYear].wrong += 1;
            } else if (statusLower.includes('time') || statusLower.includes('tle')) {
                monthlyStatusBreakdown[monthYear].tle += 1;
            } else {
                monthlyStatusBreakdown[monthYear].other += 1;
            }
            monthlyStatusBreakdown[monthYear].total += 1;
        });

        const activeDates = Array.from(activeDatesSet).sort();

        let currentStreak = 0;
        let maxStreak = 0;
        let tempStreak = 0;

        const today = new Date().toISOString().split('T')[0];
        const yesterdayDate = new Date();
        yesterdayDate.setDate(yesterdayDate.getDate() - 1);
        const yesterday = yesterdayDate.toISOString().split('T')[0];

        let checkDate = new Date();

        if (activeDatesSet.has(today) || activeDatesSet.has(yesterday)) {
            if (!activeDatesSet.has(today)) {
                checkDate.setDate(checkDate.getDate() - 1);
            }
            while (true) {
                const dateStr = checkDate.toISOString().split('T')[0];
                if (activeDatesSet.has(dateStr)) {
                    currentStreak++;
                    checkDate.setDate(checkDate.getDate() - 1);
                } else {
                    break;
                }
            }
        }

        if (activeDates.length > 0) {
            tempStreak = 1;
            maxStreak = 1;
            for (let i = 1; i < activeDates.length; i++) {
                const prev = new Date(activeDates[i - 1]);
                const curr = new Date(activeDates[i]);
                const diffTime = Math.abs(curr - prev);
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                if (diffDays === 1) {
                    tempStreak++;
                } else {
                    tempStreak = 1;
                }
                if (tempStreak > maxStreak) maxStreak = tempStreak;
            }
        }

        return res.status(200).json({
            streak: currentStreak,
            maxStreak: Math.max(maxStreak, currentStreak),
            totalSubmissions: submissions.length,
            activeDates,
            dailyCounts,
            monthlyCounts: dailyCounts,
            monthlyStatusBreakdown
        });
    } catch (e) {
        return res.status(500).json({ error: e.message });
    }
};