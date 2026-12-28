package com.codelens.refactoring;

import java.util.List;

public class EngineTest {

    public static void main(String[] args) {

        String sourceCode = """
                public class Employee {

                    public String name;
                    public int age;

                    public String getName() {
                        return name;
                    }

                    public void setName(String name) {
                        this.name = name;
                    }

                    public void printName() {
                        System.out.println(getName());
                    }

                    public void printAge() {
                        System.out.println(age);
                    }

                    public void printAgain() {
                        System.out.println(age);
                    }
                }
                """;

        RefactoringEngine engine = new RefactoringEngine();

        System.out.println("Total registered refactorers: "
                + engine.getTotalRefactorers());

        List<RefactoringProposal> proposals =
                engine.analyzeAll(sourceCode);

        System.out.println("\n===== GENERATED PROPOSALS =====");

        int count = 1;

        for (RefactoringProposal proposal : proposals) {

            System.out.println("\nProposal " + count);

            System.out.println("Smell: "
                    + proposal.getSmellName());

            System.out.println("Original Code:");
            System.out.println(proposal.getOriginalCode());

            System.out.println("Proposed Code:");
            System.out.println(proposal.getProposedCode());

            System.out.println("Explanation: "
                    + proposal.getExplanation());

            System.out.println("Safe to Apply: "
                    + proposal.isSafeToApply());

            System.out.println("Approval Status: "
                    + proposal.getApprovalStatus());

            count++;
        }

        System.out.println("\nTotal proposals generated: "
                + proposals.size());
    }
}