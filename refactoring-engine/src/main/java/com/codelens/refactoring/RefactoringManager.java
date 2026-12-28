package com.codelens.refactoring;

import java.util.Scanner;

public class RefactoringManager {

    private final RefactoringValidator validator =
            new RefactoringValidator();

    private final Scanner scanner = new Scanner(System.in);

    // Request user approval for a proposal.
    public boolean requestApproval(RefactoringProposal proposal) {

        if (proposal == null) {
            System.out.println("Invalid refactoring proposal.");
            return false;
        }

        System.out.println("\n==================================");
        System.out.println("     REFACTORING PROPOSAL");
        System.out.println("==================================");

        System.out.println("Code Smell: "
                + proposal.getSmellName());

        System.out.println("Detection ID: "
                + proposal.getDetectionId());

        System.out.println("\nOriginal Code:");
        System.out.println(proposal.getOriginalCode());

        System.out.println("\nProposed Code:");
        System.out.println(proposal.getProposedCode());

        System.out.println("\nExplanation:");
        System.out.println(proposal.getExplanation());

        System.out.println("\nAutomatic Candidate: "
                + proposal.isSafeToApply());

        System.out.println("Current Status: "
                + proposal.getApprovalStatus());

        System.out.println("----------------------------------");

        System.out.print("Do you approve this proposal? (yes/no): ");

        String answer = scanner.nextLine().trim();

        if (answer.equalsIgnoreCase("yes")) {

            proposal.approve();

            System.out.println("Proposal approved.");

        } else {

            proposal.reject();

            System.out.println("Proposal rejected.");

            return false;
        }

        String validationResult =
                validator.validate(proposal);

        if (!validationResult.equals("VALID")) {

            System.out.println(
                    "Validation failed: " + validationResult
            );

            return false;
        }

        System.out.println("Proposal passed preliminary validation.");

        return true;
    }

    // Apply an approved automatic refactoring.
    public String applyApproved(
            String sourceCode,
            RefactoringProposal proposal,
            RefactoringEngine engine) {

        if (proposal == null || engine == null) {
            return sourceCode;
        }

        if (!validator.isValid(proposal)) {

            System.out.println(
                    "Cannot apply: " + validator.validate(proposal)
            );

            return sourceCode;
        }

        CodeSmellRefactor refactorer =
                engine.getRefactorer(proposal.getSmellName());

        if (refactorer == null) {

            System.out.println("Refactoring class not found.");

            return sourceCode;
        }

        String updatedCode =
                refactorer.apply(sourceCode, proposal);

        if (updatedCode.equals(sourceCode)) {

            System.out.println("No source code changes were made.");

        } else {

            System.out.println("Refactoring applied.");
        }

        return updatedCode;
    }

    public RefactoringValidator getValidator() {
        return validator;
    }
}