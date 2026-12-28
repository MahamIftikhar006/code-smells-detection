package com.codelens.refactoring;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

public class RefactoringWorkflowTest {

    public static void main(String[] args) throws Exception {

        String sourceCode = """
                public class Employee {

                    public String name;

                    public String getName() {
                        return name;
                    }

                    public void printName() {
                        System.out.println(getName());
                    }
                }
                """;

        RefactoringEngine engine = new RefactoringEngine();

        RefactoringManager manager = new RefactoringManager();

        List<RefactoringProposal> proposals =
                engine.analyzeAll(sourceCode);

        String updatedCode = sourceCode;

        int appliedCount = 0;

        for (RefactoringProposal proposal : proposals) {

            // Manual suggestions cannot be applied automatically.
            if (!proposal.isSafeToApply()) {
                continue;
            }

            // Ask for user approval.
            boolean approved =
                    manager.requestApproval(proposal);

            if (!approved) {
                continue;
            }

            // Apply the approved refactoring.
            String newCode = manager.applyApproved(
                    updatedCode,
                    proposal,
                    engine
            );

            if (!newCode.equals(updatedCode)) {

                updatedCode = newCode;

                appliedCount++;
            }
        }

        // Create a separate output folder.
        Path outputDirectory =
                Path.of("target", "refactored");

        Files.createDirectories(outputDirectory);

        // Save the refactored code separately.
        Path outputFile =
                outputDirectory.resolve("Employee.java");

        Files.writeString(outputFile, updatedCode);

        System.out.println("\n===== FINAL RESULT =====");

        System.out.println("Total proposals: "
                + proposals.size());

        System.out.println("Total refactorings applied: "
                + appliedCount);

        System.out.println("Output file: "
                + outputFile.toAbsolutePath());

        System.out.println("\nFinal Java Code:");

        System.out.println(updatedCode);
    }
}