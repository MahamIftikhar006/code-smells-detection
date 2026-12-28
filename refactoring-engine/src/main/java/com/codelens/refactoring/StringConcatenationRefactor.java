
package com.codelens.refactoring;

import com.github.javaparser.StaticJavaParser;
import com.github.javaparser.ast.CompilationUnit;
import com.github.javaparser.ast.expr.AssignExpr;
import com.github.javaparser.ast.expr.BinaryExpr;
import com.github.javaparser.ast.expr.Expression;
import com.github.javaparser.ast.stmt.ForStmt;
import com.github.javaparser.ast.stmt.ForEachStmt;
import com.github.javaparser.ast.stmt.WhileStmt;
import com.github.javaparser.ast.stmt.Statement;

import java.util.ArrayList;
import java.util.List;

public class StringConcatenationRefactor implements CodeSmellRefactor {

    @Override
    public String getSmellName() {
        return "String Concatenation";
    }

    @Override
    public List<RefactoringProposal> analyze(String sourceCode) {

        List<RefactoringProposal> proposals = new ArrayList<>();

        try {

            CompilationUnit cu =
                    StaticJavaParser.parse(sourceCode);

            List<Statement> loops = new ArrayList<>();

            loops.addAll(cu.findAll(ForStmt.class));
            loops.addAll(cu.findAll(ForEachStmt.class));
            loops.addAll(cu.findAll(WhileStmt.class));

            for (Statement loop : loops) {

                for (AssignExpr assignment :
                        loop.findAll(AssignExpr.class)) {

                    if (assignment.getOperator()
                            != AssignExpr.Operator.PLUS) {
                        continue;
                    }

                    String variableName =
                            assignment.getTarget().toString();

                    String originalCode = assignment.toString();

                    String proposedCode =
                            "Use StringBuilder for repeated string "
                            + "concatenation inside this loop.";

                    String explanation =
                            "Repeated String concatenation inside a loop "
                            + "can create unnecessary temporary String "
                            + "objects. StringBuilder may improve efficiency.";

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
                    "String concatenation analysis failed: "
                    + e.getMessage()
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

        // Converting concatenation to StringBuilder safely requires
        // checking initialization, variable scope and final usage.
        // This version provides an assisted proposal only.

        return sourceCode;
    }
}
