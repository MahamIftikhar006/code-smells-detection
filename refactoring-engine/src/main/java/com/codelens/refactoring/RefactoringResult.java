package com.codelens.refactoring;

public class RefactoringResult {

    private boolean successful;
    private String message;
    private String outputFilePath;
    private int totalRefactored;

    public RefactoringResult(
            boolean successful,
            String message,
            String outputFilePath,
            int totalRefactored) {

        this.successful = successful;
        this.message = message;
        this.outputFilePath = outputFilePath;
        this.totalRefactored = totalRefactored;
    }

    public boolean isSuccessful() {
        return successful;
    }

    public String getMessage() {
        return message;
    }

    public String getOutputFilePath() {
        return outputFilePath;
    }

    public int getTotalRefactored() {
        return totalRefactored;
    }

    public void displayResult() {

        System.out.println("\n===== REFACTORING RESULT =====");

        System.out.println("Successful: " + successful);

        System.out.println("Message: " + message);

        System.out.println("Output file: " + outputFilePath);

        System.out.println("Total refactored: " + totalRefactored);
    }
}