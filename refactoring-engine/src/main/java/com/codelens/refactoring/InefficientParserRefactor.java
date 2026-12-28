
package com.codelens.refactoring;

import com.github.javaparser.StaticJavaParser;
import com.github.javaparser.ast.CompilationUnit;
import com.github.javaparser.ast.expr.ObjectCreationExpr;
import com.github.javaparser.ast.expr.MethodCallExpr;

import java.util.ArrayList;
import java.util.List;

public class InefficientParserRefactor implements CodeSmellRefactor {

    @Override
    public String getSmellName() {
        return "Inefficient Data Format Parser";
    }

    @Override
    public List<RefactoringProposal> analyze(String sourceCode) {

        List<RefactoringProposal> proposals = new ArrayList<>();

        try {

            CompilationUnit cu =
                    StaticJavaParser.parse(sourceCode);

            for (ObjectCreationExpr creation :
                    cu.findAll(ObjectCreationExpr.class)) {

                String typeName =
                        creation.getType().getNameAsString();

                if (!typeName.equals("SimpleDateFormat")
                        && !typeName.equals("DateTimeFormatter")) {
                    continue;
                }

                String originalCode = creation.toString();

                String proposedCode =
                        "Consider reusing a shared formatter when "
                        + "the formatter configuration is immutable "
                        + "and its thread-safety requirements are met.";

                String explanation =
                        "Creating formatter objects repeatedly can add "
                        + "unnecessary overhead. Reusing an appropriate "
                        + "formatter may improve performance. "
                        + "SimpleDateFormat is not thread-safe, so "
                        + "shared reuse requires special care.";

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

            for (MethodCallExpr call :
                    cu.findAll(MethodCallExpr.class)) {

                if (!call.getNameAsString().equals("getInstance")) {
                    continue;
                }

                if (!call.getScope().isPresent()) {
                    continue;
                }

                String scope = call.getScope().get().toString();

                if (!scope.equals("Calendar")
                        && !scope.equals("NumberFormat")) {
                    continue;
                }

                proposals.add(
                        new RefactoringProposal(
                                0,
                                getSmellName(),
                                call.toString(),
                                "Consider reusing a configured parser "
                                + "or formatter when appropriate.",
                                "Repeated factory calls may create "
                                + "unnecessary formatter or parser objects.",
                                false
                        )
                );
            }

        } catch (Exception e) {

            System.out.println(
                    "Parser analysis failed: " + e.getMessage()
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

        // Reuse requires checking configuration, lifecycle and
        // thread-safety. No automatic transformation is performed.

        return sourceCode;
    }
}
