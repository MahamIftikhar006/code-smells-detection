
const express = require("express");
const path = require("path");
const router = express.Router();

const pool = require("../config/db");
const {
    applyApprovedRefactoring
} = require("../services/refactoringService");

// Check login
router.use((req, res, next) => {
    if (!req.session || !req.session.user) {
        return res.status(401).json({
            message: "Please log in first."
        });
    }

    next();
});

// GET all analysis history, statistics and analytics
router.get("/", async (req, res) => {
    try {
        let userId = req.session.user.user_id;

        let stats = await pool.query(
            `SELECT
                COUNT(*)::INTEGER AS total_analyses,
                COALESCE(SUM(total_smells), 0)::INTEGER AS total_smells,
                (
                    SELECT COUNT(*)::INTEGER
                    FROM analysis_files af
                    JOIN analyses a2
                    ON af.analysis_id = a2.analysis_id
                    WHERE a2.user_id = $1
                ) AS total_files
             FROM analyses
             WHERE user_id = $1`,
            [userId]
        );

        let history = await pool.query(
            `SELECT
                a.analysis_id,
                a.file_name,
                a.total_smells,
                a.analysis_status,
                a.created_at,
                COUNT(DISTINCT af.file_id)::INTEGER AS java_files
             FROM analyses a
             LEFT JOIN analysis_files af
             ON a.analysis_id = af.analysis_id
             WHERE a.user_id = $1
             GROUP BY a.analysis_id
             ORDER BY a.created_at DESC`,
            [userId]
        );

        let severity = await pool.query(
            `SELECT
                ds.severity,
                COUNT(*)::INTEGER AS total
             FROM detected_smells ds
             JOIN analyses a
             ON ds.analysis_id = a.analysis_id
             WHERE a.user_id = $1
             GROUP BY ds.severity`,
            [userId]
        );

        res.json({
            totalAnalyses: stats.rows[0].total_analyses,
            totalFiles: stats.rows[0].total_files,
            totalSmells: stats.rows[0].total_smells,
            analyses: history.rows,
            severityDistribution: severity.rows
        });

    } catch (error) {
        console.error("Results history error:", error);

        res.status(500).json({
            message: "Unable to retrieve analysis history."
        });
    }
});

// GET detailed results for one analysis
router.get("/:analysisId", async (req, res) => {
    try {
        let userId = req.session.user.user_id;
        let analysisId = req.params.analysisId;

        // Verify analysis ownership
        let ownership = await pool.query(
            `SELECT analysis_id
             FROM analyses
             WHERE analysis_id = $1
             AND user_id = $2`,
            [analysisId, userId]
        );

        if (ownership.rows.length === 0) {
            return res.status(404).json({
                message: "Analysis not found."
            });
        }

        // Get detected smell instances
        let result = await pool.query(
            `SELECT
                ds.detection_id,
                ds.line_number,
                ds.code_snippet,
                ds.severity,
                ds.explanation,
                ds.suggestion,
                st.smell_name,
                af.file_name
             FROM detected_smells ds
             JOIN smell_types st
             ON ds.smell_id = st.smell_id
             LEFT JOIN analysis_files af
             ON ds.file_id = af.file_id
             WHERE ds.analysis_id = $1
             ORDER BY ds.detection_id`,
            [analysisId]
        );

        // Get saved refactoring proposals
        let refactorings = await pool.query(
            `SELECT
                r.refactoring_id,
                r.detection_id,
                r.original_code,
                r.refactored_code,
                r.suggestion,
                r.approval_status,
                r.safe_to_apply,
                r.created_at,
                st.smell_name,
                ds.line_number,
                af.file_name
             FROM refactorings r
             JOIN detected_smells ds
             ON r.detection_id = ds.detection_id
             JOIN smell_types st
             ON ds.smell_id = st.smell_id
             LEFT JOIN analysis_files af
             ON ds.file_id = af.file_id
             WHERE ds.analysis_id = $1
             ORDER BY r.refactoring_id DESC`,
            [analysisId]
        );

        // Get all smell categories
        let smellSummary = await pool.query(
            `SELECT
                st.smell_id,
                st.smell_name,
                st.description,
                st.severity,
                st.refactoring_suggestion,
                COUNT(ds.detection_id)::INTEGER AS total
             FROM smell_types st
             LEFT JOIN detected_smells ds
             ON st.smell_id = ds.smell_id
             AND ds.analysis_id = $1
             GROUP BY
                st.smell_id,
                st.smell_name,
                st.description,
                st.severity,
                st.refactoring_suggestion
             ORDER BY st.smell_id`,
            [analysisId]
        );

        // Get severity distribution
        let severity = await pool.query(
            `SELECT
                levels.severity,
                COUNT(ds.detection_id)::INTEGER AS total
             FROM (
                VALUES
                    ('High'),
                    ('Medium'),
                    ('Low')
             ) AS levels(severity)
             LEFT JOIN detected_smells ds
             ON ds.severity = levels.severity
             AND ds.analysis_id = $1
             GROUP BY levels.severity
             ORDER BY
                CASE levels.severity
                    WHEN 'High' THEN 1
                    WHEN 'Medium' THEN 2
                    WHEN 'Low' THEN 3
                END`,
            [analysisId]
        );

        res.json({
            smells: result.rows,
            refactorings: refactorings.rows,
            smellTypeSummary: smellSummary.rows,
            severityDistribution: severity.rows
        });

    } catch (error) {
        console.error("Detailed results error:", error);

        res.status(500).json({
            message: "Unable to retrieve detected smells."
        });
    }
});

// APPROVE OR REJECT a refactoring proposal
router.patch(
    "/:analysisId/refactorings/:refactoringId",
    async (req, res) => {
        try {
            let userId = req.session.user.user_id;
            let analysisId = req.params.analysisId;
            let refactoringId = req.params.refactoringId;
            let status = req.body.status;

            if (!["APPROVED", "REJECTED"].includes(status)) {
                return res.status(400).json({
                    message: "Invalid approval status"
                });
            }

            let result = await pool.query(
                `UPDATE refactorings r
                 SET approval_status = $1
                 FROM detected_smells ds
                 JOIN analyses a
                   ON ds.analysis_id = a.analysis_id
                 WHERE r.detection_id = ds.detection_id
                   AND r.refactoring_id = $2
                   AND a.analysis_id = $3
                   AND a.user_id = $4
                 RETURNING r.*`,
                [status, refactoringId, analysisId, userId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    message: "Refactoring proposal not found"
                });
            }

            res.json({
                message: "Approval status updated successfully",
                refactoring: result.rows[0]
            });

        } catch (error) {
            console.error("Approval error:", error);

            res.status(500).json({
                message: "Failed to update approval status"
            });
        }
    }
);

// APPLY one approved refactoring and download the updated Java file
router.post(
    "/:analysisId/refactorings/:refactoringId/apply",
    async (req, res) => {
        try {
            let userId = req.session.user.user_id;
            let analysisId = req.params.analysisId;
            let refactoringId = req.params.refactoringId;

            // Retrieve proposal and original file from the database.
            // Also verify that the analysis belongs to the logged-in user.
            let result = await pool.query(
                `SELECT
                    r.refactoring_id,
                    r.detection_id,
                    r.original_code,
                    r.refactored_code,
                    r.suggestion,
                    r.approval_status,
                    r.safe_to_apply,
                    st.smell_name,
                    af.file_name,
                    af.source_code
                 FROM refactorings r
                 JOIN detected_smells ds
                   ON r.detection_id = ds.detection_id
                 JOIN analyses a
                   ON ds.analysis_id = a.analysis_id
                 JOIN smell_types st
                   ON ds.smell_id = st.smell_id
                 JOIN analysis_files af
                   ON ds.file_id = af.file_id
                 WHERE r.refactoring_id = $1
                   AND a.analysis_id = $2
                   AND a.user_id = $3`,
                [refactoringId, analysisId, userId]
            );

            if (result.rows.length === 0) {
                return res.status(404).json({
                    message: "Refactoring proposal or original file not found."
                });
            }

            let proposal = result.rows[0];

            // Only approved proposals can be applied.
            if (proposal.approval_status !== "APPROVED") {
                return res.status(403).json({
                    message: "Please approve this refactoring before applying it."
                });
            }

            // Only safe proposals can be applied automatically.
            if (proposal.safe_to_apply !== true) {
                return res.status(403).json({
                    message: "This refactoring is not marked safe to apply."
                });
            }

            if (!proposal.source_code) {
                return res.status(400).json({
                    message: "Original Java source code is unavailable."
                });
            }

            // Apply using the Java refactoring engine.
            let applied = await applyApprovedRefactoring(
                proposal.source_code,
                proposal
            );

            if (
                !applied ||
                applied.success !== true ||
                typeof applied.sourceCode !== "string"
            ) {
                return res.status(400).json({
                    message: applied?.message || "Unable to apply this refactoring."
                });
            }

            if (applied.sourceCode === proposal.source_code) {
                return res.status(400).json({
                    message: "No changes were made to the original Java file."
                });
            }

            // Create a safe download filename.
            let originalName = path.basename(
                proposal.file_name || "JavaFile.java"
            );

            let extension = path.extname(originalName) || ".java";
            let baseName = path.basename(originalName, extension);

            let downloadName = `${baseName}_Refactored${extension}`
                .replace(/[^a-zA-Z0-9._-]/g, "_");

            res.setHeader(
                "Content-Type",
                "text/plain; charset=utf-8"
            );

            res.setHeader(
                "Content-Disposition",
                `attachment; filename="${downloadName}"`
            );

            return res.send(applied.sourceCode);

        } catch (error) {
            console.error("Apply refactoring error:", error);

            res.status(500).json({
                message: "Failed to apply the refactoring.",
                error: error.message
            });
        }
    }
);

module.exports = router;
