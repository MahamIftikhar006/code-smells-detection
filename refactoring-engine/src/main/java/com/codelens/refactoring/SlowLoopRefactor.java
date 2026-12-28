
package com.codelens.refactoring;

import com.github.javaparser.StaticJavaParser;
import com.github.javaparser.ast.CompilationUnit;
import com.github.javaparser.ast.stmt.ForStmt;
import com.github.javaparser.ast.stmt.ForEachStmt;
import com.github.javaparser.ast.stmt.WhileStmt;
import com.github.javaparser.ast.expr.MethodCallExpr;
import com.github.javaparser.ast.expr.ObjectCreationExpr;

import java.util.ArrayList;
import java.util.List;

public class SlowLoopRefactor implements CodeSmellRefactor {

    @Override
    public String getSmellName() {
        return "Slow Loop";
    }

    @Override
    public List<RefactoringProposal> analyze(String sourceCode) {

        List<RefactoringProposal> proposals = new ArrayList<>();

        try {

            CompilationUnit cu =
                    StaticJavaParser.parse(sourceCode);

            List<com.github.javaparser.ast.stmt.Statement> loops =
                    new ArrayList<>();

            loops.addAll(cu.findAll(ForStmt.class));
            loops.addAll(cu.findAll(ForEachStmt.class));
            loops.addAll(cu.findAll(WhileStmt.class));

            for (com.github.javaparser.ast.stmt.Statement loop : loops) {

                // Detect object creation inside loops.
                for (ObjectCreationExpr creation :
                        loop.findAll(ObjectCreationExpr.class)) {

                    proposals.add(
                            new RefactoringProposal(
                                    0,
                                    getSmellName(),
                                    creation.toString(),
                                    "Consider moving object creation outside "
                                    + "the loop or reusing an existing object.",
                                    "Creating objects repeatedly inside a loop "
                                    + "may cause unnecessary memory allocation. "
                                    + "Check whether the object can be reused.",
                                    false
                            )
                    );
                }

                // Detect potentially expensive method calls.
                for (MethodCallExpr call :
                        loop.findAll(MethodCallExpr.class)) {

                    String methodName = call.getNameAsString();

                    if (methodName.equals("size")
                            || methodName.equals("length")
                            || methodName.equals("isEmpty")) {
                        continue;
                    }

                    if (methodName.equals("execute")
                            || methodName.equals("executeQuery")
                            || methodName.equals("readAllBytes")
                            || methodName.equals("readString")) {

                        proposals.add(
                                new RefactoringProposal(
                                        0,
                                        getSmellName(),
                                        call.toString(),
                                        "Consider moving this expensive "
                                        + "operation outside the loop "
                                        + "when its result does not change.",
                                        "The method '" + methodName
                                        + "' is called inside a loop. "
                                        + "Repeated expensive operations "
                                        + "may reduce performance.",
                                        false
                                )
                        );
                    }
                }
            }

        } catch (Exception e) {

            System.out.println(
                    "Slow loop analysis failed: " + e.getMessage()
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

        // Moving operations outside loops requires checking
        // dependencies and whether their results change per iteration.
        // This version provides an assisted proposal only.

        return sourceCode;
    }
}
