package com.codelens.refactoring;

public class RefactoringValidator {

    public String validate(RefactoringProposal proposal) {

        if (proposal == null) {
            return "Invalid proposal.";
        }

        if (proposal.getOriginalCode() == null
                || proposal.getOriginalCode().trim().isEmpty()) {

            return "Original code is missing.";
        }

        if (proposal.getProposedCode() == null
                || proposal.getProposedCode().trim().isEmpty()) {

            return "Proposed code is missing.";
        }

        if (proposal.getOriginalCode()
                .equals(proposal.getProposedCode())) {

            return "No changes are proposed.";
        }

        if (!proposal.isSafeToApply()) {
            return "Transformation requires additional validation.";
        }

        if (!proposal.isApproved()) {
            return "User approval is required.";
        }

        return "VALID";
    }

    public boolean isValid(RefactoringProposal proposal) {

        return validate(proposal).equals("VALID");
    }
}