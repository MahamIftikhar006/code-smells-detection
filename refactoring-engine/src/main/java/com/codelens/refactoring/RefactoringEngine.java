package com.codelens.refactoring;

import java.util.ArrayList;
import java.util.List;

public class RefactoringEngine {

    private List<CodeSmellRefactor> refactorers;

    public RefactoringEngine() {

        refactorers = new ArrayList<>();

        // Register all 15 refactoring classes.
        refactorers.add(new InefficientDataStructureRefactor());
        refactorers.add(new InternalGetterSetterRefactor());
        refactorers.add(new LeakingThreadRefactor());
        refactorers.add(new MemberIgnoringMethodRefactor());
        refactorers.add(new PublicDataRefactor());
        refactorers.add(new StringConcatenationRefactor());
        refactorers.add(new InefficientParserRefactor());
        refactorers.add(new LeakingInnerClassRefactor());
        refactorers.add(new SlowLoopRefactor());
        refactorers.add(new UnclosedClosableRefactor());
        refactorers.add(new NestedLoopsRefactor());
        refactorers.add(new InefficientSQLRefactor());
        refactorers.add(new LazyClassRefactor());
        refactorers.add(new SmallMethodRefactor());
        refactorers.add(new DuplicateCodeRefactor());
    }

    // Run all registered refactoring analyzers.
    public List<RefactoringProposal> analyzeAll(String sourceCode) {

        List<RefactoringProposal> allProposals =
                new ArrayList<>();

        for (CodeSmellRefactor refactorer : refactorers) {

            System.out.println(
                    "\nAnalyzing: " + refactorer.getSmellName()
            );

            List<RefactoringProposal> proposals =
                    refactorer.analyze(sourceCode);

            if (proposals != null) {
                allProposals.addAll(proposals);
            }
        }

        System.out.println("\n================================");
        System.out.println("REFACTORING ANALYSIS COMPLETED");
        System.out.println("Total proposals: " + allProposals.size());
        System.out.println("================================");

        return allProposals;
    }

    // Get the registered refactoring classes.
    public List<CodeSmellRefactor> getRefactorers() {
        return refactorers;
    }

    // Find a refactoring class by its smell name.
    public CodeSmellRefactor getRefactorer(String smellName) {

        for (CodeSmellRefactor refactorer : refactorers) {

            if (refactorer.getSmellName()
                    .equalsIgnoreCase(smellName)) {

                return refactorer;
            }
        }

        return null;
    }

    // Return the number of registered refactoring classes.
    public int getTotalRefactorers() {
        return refactorers.size();
    }
}