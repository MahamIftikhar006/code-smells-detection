
package com.codelens.refactoring;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import java.nio.charset.StandardCharsets;
import java.util.List;

public class BackendRefactoringRunner {

    private static final Gson gson =
            new GsonBuilder().serializeNulls().create();

    public static void main(String[] args) {

        java.io.PrintStream jsonOutput = System.out;
        System.setOut(System.err);

        try {

            String input = new String(
                    System.in.readAllBytes(),
                    StandardCharsets.UTF_8
            );

            if (input.trim().isEmpty()) {
                throw new IllegalArgumentException(
                        "Input is required."
                );
            }

            // Initialize the refactoring engine.
            RefactoringEngine engine = new RefactoringEngine();

            // Apply operation receives JSON.
            if (input.trim().startsWith("{")) {

                JsonObject request =
                        JsonParser.parseString(input).getAsJsonObject();

                String operation =
                        request.has("operation")
                        ? request.get("operation").getAsString()
                        : "analyze";

                if ("apply".equalsIgnoreCase(operation)) {

                    applyRefactoring(request, engine, jsonOutput);
                    return;
                }

                if ("analyze".equalsIgnoreCase(operation)) {

                    String sourceCode =
                            request.get("sourceCode").getAsString();

                    analyzeSource(sourceCode, engine, jsonOutput);
                    return;
                }

                throw new IllegalArgumentException(
                        "Unknown operation: " + operation
                );
            }

            // Backward compatibility:
            // Existing Node.js analysis sends raw Java source.
            analyzeSource(input, engine, jsonOutput);

        } catch (Exception e) {

            System.err.println(
                    "Refactoring runner failed: " + e.getMessage()
            );

            JsonObject error = new JsonObject();
            error.addProperty("success", false);
            error.addProperty("message", e.getMessage());

            jsonOutput.println(gson.toJson(error));
            jsonOutput.flush();

            System.exit(1);
        }
    }

    private static void analyzeSource(
            String sourceCode,
            RefactoringEngine engine,
            java.io.PrintStream jsonOutput) {

        if (sourceCode == null || sourceCode.trim().isEmpty()) {
            throw new IllegalArgumentException(
                    "Java source code is required."
            );
        }

        List<RefactoringProposal> proposals =
                engine.analyzeAll(sourceCode);

        jsonOutput.println(gson.toJson(proposals));
        jsonOutput.flush();
    }

    private static void applyRefactoring(
            JsonObject request,
            RefactoringEngine engine,
            java.io.PrintStream jsonOutput) {

        String sourceCode =
                request.get("sourceCode").getAsString();

        JsonObject proposalData =
                request.getAsJsonObject("proposal");

        if (proposalData == null) {
            throw new IllegalArgumentException(
                    "Refactoring proposal is missing."
            );
        }

        RefactoringProposal proposal =
                new RefactoringProposal(
                        proposalData.get("detectionId").getAsInt(),
                        proposalData.get("smellName").getAsString(),
                        proposalData.get("originalCode").getAsString(),
                        proposalData.get("proposedCode").getAsString(),
                        proposalData.get("explanation").getAsString(),
                        proposalData.get("safeToApply").getAsBoolean()
                );

        String approvalStatus =
                proposalData.get("approvalStatus").getAsString();

        proposal.setApprovalStatus(approvalStatus);

        if (!proposal.isApproved()) {
            throw new IllegalArgumentException(
                    "This proposal has not been approved."
            );
        }

        RefactoringManager manager =
                new RefactoringManager();

        String updatedCode =
                manager.applyApproved(
                        sourceCode,
                        proposal,
                        engine
                );

        if (updatedCode.equals(sourceCode)) {
            throw new IllegalStateException(
                    "No changes were made. The refactoring may not match the source code."
            );
        }

        JsonObject response = new JsonObject();

        response.addProperty("success", true);
        response.addProperty("sourceCode", updatedCode);
        response.addProperty(
                "message",
                "Approved refactoring applied successfully."
        );

        jsonOutput.println(gson.toJson(response));
        jsonOutput.flush();
    }
}
