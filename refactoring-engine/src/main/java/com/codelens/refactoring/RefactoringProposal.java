
package com.codelens.refactoring;

public class RefactoringProposal {

    private int detectionId;
    private String smellName;
    private String originalCode;
    private String proposedCode;
    private String explanation;

    private boolean safeToApply;
    private String approvalStatus;

    public RefactoringProposal(
            int detectionId,
            String smellName,
            String originalCode,
            String proposedCode,
            String explanation,
            boolean safeToApply) {

        this.detectionId = detectionId;
        this.smellName = smellName;
        this.originalCode = originalCode;
        this.proposedCode = proposedCode;
        this.explanation = explanation;
        this.safeToApply = safeToApply;
        this.approvalStatus = "PENDING";
    }

    public int getDetectionId() {
        return detectionId;
    }

    public void setDetectionId(int detectionId) {
        this.detectionId = detectionId;
    }

    public String getSmellName() {
        return smellName;
    }

    public String getOriginalCode() {
        return originalCode;
    }

    public String getProposedCode() {
        return proposedCode;
    }

    public String getExplanation() {
        return explanation;
    }

    public boolean isSafeToApply() {
        return safeToApply;
    }

    public String getApprovalStatus() {
        return approvalStatus;
    }

    public void approve() {
        approvalStatus = "APPROVED";
    }

    public void reject() {
        approvalStatus = "REJECTED";
    }

    public void setApprovalStatus(String approvalStatus) {

        if ("APPROVED".equalsIgnoreCase(approvalStatus)) {
            approve();
        } else if ("REJECTED".equalsIgnoreCase(approvalStatus)) {
            reject();
        } else {
            this.approvalStatus = "PENDING";
        }
    }

    public boolean isApproved() {
        return "APPROVED".equalsIgnoreCase(approvalStatus);
    }
}
