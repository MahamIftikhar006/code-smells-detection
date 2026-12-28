const express = require("express");
const router = express.Router();
const multer = require("multer");
const AdmZip = require("adm-zip");

const pool = require("../config/db");
const detectPublicData = require("../detectors/publicData");

const {
    analyzeRefactoring
} = require("../services/refactoringService");

const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }
});

// Normalize smell names for matching
function normalizeName(name) {
    if (name === "Public Data Members") {
        return "Public Data";
    }

    return name;
}

// Ignore formatting differences when matching code
function normalizeCode(code) {
    return (code || "")
        .replace(/\s+/g, "")
        .trim();
}

router.post("/", (req, res, next) => {

    if (!req.session || !req.session.user) {
        return res.status(401).json({
            message: "Please log in before uploading a project."
        });
    }

    next();

}, upload.single("file"), async (req, res) => {

    let client;
    let transactionStarted = false;

    try {

        if (!req.file) {
            return res.status(400).json({
                message: "Please upload a ZIP file"
            });
        }

        if (!req.file.originalname.toLowerCase().endsWith(".zip")) {
            return res.status(400).json({
                message: "Only ZIP files are allowed"
            });
        }

        let zip = new AdmZip(req.file.buffer);
        let entries = zip.getEntries();

        let results = [];
        let javaFiles = 0;
        let totalSize = 0;

        if (entries.length > 500) {
            return res.status(400).json({
                message: "Too many files in ZIP"
            });
        }

        // Analyze Java files
        for (let entry of entries) {

            if (entry.isDirectory) continue;

            if (!entry.entryName.toLowerCase().endsWith(".java")) {
                continue;
            }

            totalSize += entry.header.size;

            if (totalSize > 5 * 1024 * 1024) {
                return res.status(400).json({
                    message: "Java source files exceed the size limit"
                });
            }

            let code = entry.getData().toString("utf8");

            // Existing smell detection
            let smells = detectPublicData(code);

            // Generate Java refactoring proposals
            let proposals = [];

            if (code.trim()) {
                proposals = await analyzeRefactoring(code);
            }

            javaFiles++;

            results.push({
                fileName: entry.entryName,
                sourceCode: code,
                totalSmells: smells.length,
                smells: smells,
                totalProposals: proposals.length,
                proposals: proposals
            });
        }

        if (javaFiles === 0) {
            return res.status(400).json({
                message: "No Java files found in ZIP"
            });
        }

        let totalSmells = results.reduce(
            (sum, file) => sum + file.totalSmells, 0
        );

        let totalProposals = results.reduce(
            (sum, file) => sum + file.totalProposals, 0
        );

        let savedProposals = 0;

        let userId = req.session.user.user_id;

        client = await pool.connect();

        await client.query("BEGIN");
        transactionStarted = true;

        // Save the main analysis
        let analysisResult = await client.query(
            `INSERT INTO analyses
            (user_id, file_name, source_code, total_smells, analysis_status)
            VALUES ($1, $2, $3, $4, $5)
            RETURNING analysis_id`,
            [
                userId,
                req.file.originalname,
                results.map(file => file.sourceCode).join("\n\n"),
                totalSmells,
                "Completed"
            ]
        );

        let analysisId = analysisResult.rows[0].analysis_id;

        // Save individual Java files and their smells
        for (let file of results) {

            let fileResult = await client.query(
                `INSERT INTO analysis_files
                (analysis_id, file_name, source_code, total_smells)
                VALUES ($1, $2, $3, $4)
                RETURNING file_id`,
                [
                    analysisId,
                    file.fileName,
                    file.sourceCode,
                    file.totalSmells
                ]
            );

            let fileId = fileResult.rows[0].file_id;

            for (let smell of file.smells) {

                let smellName = normalizeName(smell.name);

                let smellTypeResult = await client.query(
                    `SELECT smell_id
                     FROM smell_types
                     WHERE smell_name = $1`,
                    [smellName]
                );

                if (smellTypeResult.rows.length === 0) {
                    throw new Error(
                        "Smell type not found: " + smellName
                    );
                }

                let smellId = smellTypeResult.rows[0].smell_id;

                // Save detected smell and retrieve its ID
                let detectionResult = await client.query(
                    `INSERT INTO detected_smells
                    (
                        analysis_id,
                        file_id,
                        smell_id,
                        line_number,
                        code_snippet,
                        severity,
                        explanation,
                        suggestion
                    )
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                    RETURNING detection_id`,
                    [
                        analysisId,
                        fileId,
                        smellId,
                        smell.line,
                        smell.snippet,
                        smell.severity,
                        smell.explanation,
                        smell.suggestion
                    ]
                );

                let detectionId =
                    detectionResult.rows[0].detection_id;

                // Match the Java proposal to the detected smell
                let matchingProposals = file.proposals.filter(
                    proposal =>
                        normalizeName(proposal.smellName) === smellName &&
                        normalizeCode(proposal.originalCode) ===
                        normalizeCode(smell.snippet)
                );

                // Only save unambiguous matches
                let matchingSmells = file.smells.filter(
                    item =>
                        normalizeName(item.name) === smellName &&
                        normalizeCode(item.snippet) ===
                        normalizeCode(smell.snippet)
                );

                if (matchingProposals.length === 1 &&
                    matchingSmells.length === 1) {

                    let proposal = matchingProposals[0];

                    await client.query(
                        `INSERT INTO refactorings
                        (
                            detection_id,
                            original_code,
                            refactored_code,
                            suggestion,
                            approval_status,
                            safe_to_apply
                        )
                        VALUES ($1, $2, $3, $4, $5, $6)`,
                        [
                            detectionId,
                            proposal.originalCode,
                            proposal.proposedCode,
                            proposal.explanation,
                            "PENDING",
                            proposal.safeToApply === true
                        ]
                    );

                    proposal.detectionId = detectionId;
                    proposal.approvalStatus = "PENDING";

                    savedProposals++;
                }
            }
        }

        await client.query("COMMIT");
        transactionStarted = false;

        res.json({
            message: "Analysis completed and saved successfully!",
            analysisId: analysisId,
            javaFiles: javaFiles,
            totalSmells: totalSmells,
            totalProposals: totalProposals,
            savedProposals: savedProposals,
            results: results.map(file => ({
                fileName: file.fileName,
                totalSmells: file.totalSmells,
                smells: file.smells,
                totalProposals: file.totalProposals,
                proposals: file.proposals
            }))
        });

    } catch (error) {

        if (client && transactionStarted) {
            await client.query("ROLLBACK");
        }

        console.error("Upload analysis error:", error);

        res.status(500).json({
            message: "Unable to analyze and save the project."
        });

    } finally {

        if (client) {
            client.release();
        }
    }
});

module.exports = router;