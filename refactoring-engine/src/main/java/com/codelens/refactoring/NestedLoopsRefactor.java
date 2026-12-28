
package com.codelens.refactoring;

import com.github.javaparser.StaticJavaParser;
import com.github.javaparser.ast.CompilationUnit;
import com.github.javaparser.ast.stmt.ForStmt;
import com.github.javaparser.ast.stmt.ForEachStmt;
import com.github.javaparser.ast.stmt.WhileStmt;
import com.github.javaparser.ast.stmt.Statement;

import java.util.ArrayList;
import java.util.List;

public class NestedLoopsRefactor implements CodeSmellRefactor {

    @Override
    public String getSmellName() {
        return "Nested Loops";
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

            for (Statement outerLoop : loops) {

                List<Statement> nestedLoops = new ArrayList<>();

                nestedLoops.addAll(outerLoop.findAll(ForStmt.class));
                nestedLoops.addAll(outerLoop.findAll(ForEachStmt.class));
                nestedLoops.addAll(outerLoop.findAll(WhileStmt.class));

                // Ignore the outer loop itself.
                nestedLoops.removeIf(loop -> loop == outerLoop);

                if (nestedLoops.isEmpty()) {
                    continue;
                }

                String originalCode = outerLoop.toString();

                String proposedCode =
                        "Consider reducing nested-loop complexity "
                        + "using a suitable map, set, or indexing strategy "
                        + "where the algorithm permits.";

                String explanation =
                        "This loop contains " + nestedLoops.size()
                        + " nested loop(s). Nested loops may increase "
                        + "time complexity. Review whether the algorithm "
                        + "can be optimized.";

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
                    "Nested loop analysis failed: " + e.getMessage()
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

        // Nested loops cannot be safely simplified without
        // understanding the algorithm and its dependencies.

        return sourceCode;
    }
}
