
const { spawn } = require("child_process");
const path = require("path");
const os = require("os");
const fs = require("fs");

// Java refactoring engine directory
const enginePath = path.resolve(
    __dirname,
    "../../refactoring-engine"
);

// Find the Maven repository.
// Windows uses USERPROFILE; Linux/Vercel uses HOME.
const homeDirectory =
    process.env.USERPROFILE ||
    process.env.HOME ||
    os.homedir();

const mavenRepo =
    process.env.MAVEN_REPO ||
    path.join(homeDirectory, ".m2", "repository");

// Required Java class and dependency paths
const requiredPaths = [
    path.join(enginePath, "target", "classes"),
    path.join(
        mavenRepo,
        "com",
        "google",
        "code",
        "gson",
        "gson",
        "2.11.0",
        "gson-2.11.0.jar"
    ),
    path.join(
        mavenRepo,
        "com",
        "github",
        "javaparser",
        "javaparser-core",
        "3.27.1",
        "javaparser-core-3.27.1.jar"
    )
];

// Build Java classpath
const classPath = requiredPaths.join(path.delimiter);

// Check whether Java engine files exist
function validateEngineFiles() {
    const missingPaths = requiredPaths.filter(
        function (filePath) {
            return !fs.existsSync(filePath);
        }
    );

    if (missingPaths.length > 0) {
        throw new Error(
            "Java engine files are missing:\n" +
            missingPaths.join("\n")
        );
    }
}

// Common function to communicate with Java
function runJava(input) {

    return new Promise(function (resolve, reject) {

        try {
            validateEngineFiles();
        } catch (error) {
            reject(error);
            return;
        }

        const javaProcess = spawn(
            "java",
            [
                "-cp",
                classPath,
                "com.codelens.refactoring.BackendRefactoringRunner"
            ],
            {
                cwd: enginePath
            }
        );

        let output = "";
        let errorOutput = "";
        let settled = false;

        function fail(error) {
            if (settled) return;

            settled = true;
            reject(error);
        }

        javaProcess.stdout.setEncoding("utf8");
        javaProcess.stderr.setEncoding("utf8");

        javaProcess.stdout.on("data", function (data) {
            output += data;
        });

        javaProcess.stderr.on("data", function (data) {
            errorOutput += data;
        });

        javaProcess.on("error", function (error) {
            fail(
                new Error(
                    "Could not start Java process: " + error.message
                )
            );
        });

        javaProcess.stdin.on("error", function (error) {
            fail(
                new Error(
                    "Java input error: " + error.message
                )
            );
        });

        javaProcess.on("close", function (exitCode) {

            if (settled) return;

            if (exitCode !== 0) {
                fail(
                    new Error(
                        errorOutput ||
                        "Java engine failed with exit code: " + exitCode
                    )
                );
                return;
            }

            try {
                const result = JSON.parse(output.trim());

                settled = true;
                resolve(result);

            } catch (error) {
                fail(
                    new Error(
                        "Invalid JSON from Java engine: " + output
                    )
                );
            }
        });

        javaProcess.stdin.end(input, "utf8");
    });
}

// Analyze source code
function analyzeRefactoring(code) {
    return runJava(code);
}

// Apply one approved refactoring
function applyApprovedRefactoring(sourceCode, proposal) {

    const request = {
        operation: "apply",

        sourceCode: sourceCode,

        proposal: {
            detectionId: proposal.detection_id,
            smellName: proposal.smell_name,
            originalCode: proposal.original_code,
            proposedCode: proposal.refactored_code,
            explanation: proposal.suggestion,
            safeToApply: proposal.safe_to_apply,
            approvalStatus: proposal.approval_status
        }
    };

    return runJava(JSON.stringify(request));
}

module.exports = {
    analyzeRefactoring,
    applyApprovedRefactoring
};
