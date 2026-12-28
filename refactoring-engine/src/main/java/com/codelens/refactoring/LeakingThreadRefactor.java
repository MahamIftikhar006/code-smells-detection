
package com.codelens.refactoring;

import com.github.javaparser.StaticJavaParser;
import com.github.javaparser.ast.CompilationUnit;
import com.github.javaparser.ast.body.MethodDeclaration;
import com.github.javaparser.ast.expr.ObjectCreationExpr;
import com.github.javaparser.ast.expr.VariableDeclarationExpr;
import com.github.javaparser.ast.stmt.ExpressionStmt;

import java.util.ArrayList;
import java.util.List;

public class LeakingThreadRefactor implements CodeSmellRefactor {

    @Override
    public String getSmellName() {
        return "Leaking Thread";
    }

    @Override
    public List<RefactoringProposal> analyze(String sourceCode) {

        List<RefactoringProposal> proposals = new ArrayList<>();

        try {

            CompilationUnit cu =
                    StaticJavaParser.parse(sourceCode);

            for (MethodDeclaration method :
                    cu.findAll(MethodDeclaration.class)) {

                for (ObjectCreationExpr creation :
                        method.findAll(ObjectCreationExpr.class)) {

                    if (!creation.getType().getNameAsString()
                            .equals("Thread")) {
                        continue;
                    }

                    if (!(creation.getParentNode().orElse(null)
                            instanceof VariableDeclarationExpr)) {
                        continue;
                    }

                    VariableDeclarationExpr declaration =
                            (VariableDeclarationExpr)
                                    creation.getParentNode().get();

                    String variableName =
                            declaration.getVariable(0).getNameAsString();

                    boolean startFound = method.findAll(
                            com.github.javaparser.ast.expr.MethodCallExpr.class
                    ).stream().anyMatch(call ->
                            call.getNameAsString().equals("start")
                            && call.getScope().isPresent()
                            && call.getScope().get().toString()
                                    .equals(variableName)
                    );

                    if (!startFound) {
                        continue;
                    }

                    String originalCode =
                            declaration.toString() + ";";

                    String proposedCode =
                            "Use an ExecutorService with a managed "
                            + "thread lifecycle instead of creating "
                            + "an unmanaged Thread.";

                    String explanation =
                            "A Thread is created and started inside method '"
                            + method.getNameAsString()
                            + "'. Its lifecycle should be managed carefully. "
                            + "Consider using ExecutorService and shutting "
                            + "it down when the task is complete.";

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
            }

        } catch (Exception e) {

            System.out.println(
                    "Thread analysis failed: " + e.getMessage()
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

        // ExecutorService conversion requires checking thread
        // ownership, task behavior and shutdown requirements.
        // No automatic transformation is performed yet.

        return sourceCode;
    }
}
