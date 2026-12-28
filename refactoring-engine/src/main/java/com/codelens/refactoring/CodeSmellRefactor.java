package com.codelens.refactoring;

import java.util.List;

public interface CodeSmellRefactor {

    // Returns the name of the code smell.
    String getSmellName();

    // Analyzes source code and returns all detected refactoring proposals.
    List<RefactoringProposal> analyze(String sourceCode);

    // Applies an approved proposal and returns the updated source code.
    String apply(String sourceCode, RefactoringProposal proposal);
}