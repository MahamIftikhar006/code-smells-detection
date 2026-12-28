package com.codelens.refactoring;

import com.github.javaparser.StaticJavaParser;
import com.github.javaparser.ast.CompilationUnit;
import com.github.javaparser.ast.body.MethodDeclaration;
import com.github.javaparser.ast.stmt.BlockStmt;

import java.util.ArrayList;
import java.util.List;

public class SmallMethodRefactor implements CodeSmellRefactor {

    @Override
    public String getSmellName() {
        return "Small Method";
    }

    @Override
    public List<RefactoringProposal> analyze(String sourceCode) {

        List<RefactoringProposal> proposals = new ArrayList<>();

        try {

            CompilationUnit cu =
                    StaticJavaParser.parse(sourceCode);

            List<MethodDeclaration> methods =
                    cu.findAll(MethodDeclaration.class);

            for (MethodDeclaration method : methods) {

                if (method.getBody().isEmpty()) {
                    continue;
                }

                BlockStmt body = method.getBody().get();

                int statementCount =
                        body.getStatements().size();

                // Consider methods with one or two statements.
                if (statementCount == 0 || statementCount > 2) {
                    continue;
                }

                String originalCode =
                        method.toString();

                String proposedCode =
                        "Review whether this method can be simplified "
                        + "or combined with a related method. "
                        + "Keep it separate if it improves readability "
                        + "or represents a clear responsibility.";

                String explanation =
                        "Method '" + method.getNameAsString()
                        + "' contains only " + statementCount
                        + " top-level statement(s). "
                        + "Review whether the method is unnecessarily small "
                        + "or whether its short size improves readability.";

                proposals.add(
                        new RefactoringProposal(
                                0,
                                getSmellName(),
                                originalCode,
                                proposedCode,
                                explanation,
                                false
                        )
                );
            }

        } catch (Exception e) {

            System.out.println(
                    "Small method analysis failed: " + e.getMessage()
            );
        }

        return proposals;
    }

    @Override
    public String apply(
            String sourceCode,
            RefactoringProposal proposal) {

        if (proposal == null
                || !proposal.isApproved()
                || !proposal.isSafeToApply()) {

            return sourceCode;
        }

        // Combining or removing methods requires checking
        // method calls and dependencies throughout the project.
        // This class therefore provides assisted suggestions only.

        return sourceCode;
    }
}