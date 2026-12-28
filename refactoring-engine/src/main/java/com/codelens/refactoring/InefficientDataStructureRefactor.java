
package com.codelens.refactoring;

import com.github.javaparser.StaticJavaParser;
import com.github.javaparser.ast.CompilationUnit;
import com.github.javaparser.ast.body.VariableDeclarator;
import com.github.javaparser.ast.expr.ObjectCreationExpr;
import com.github.javaparser.ast.type.ClassOrInterfaceType;

import java.util.ArrayList;
import java.util.List;

public class InefficientDataStructureRefactor
        implements CodeSmellRefactor {

    @Override
    public String getSmellName() {
        return "Inefficient Data Structure";
    }

    @Override
    public List<RefactoringProposal> analyze(String sourceCode) {

        List<RefactoringProposal> proposals = new ArrayList<>();

        try {

            CompilationUnit cu =
                    StaticJavaParser.parse(sourceCode);

            for (VariableDeclarator variable :
                    cu.findAll(VariableDeclarator.class)) {

                if (variable.getInitializer().isEmpty()) {
                    continue;
                }

                if (!(variable.getInitializer().get()
                        instanceof ObjectCreationExpr)) {
                    continue;
                }

                ObjectCreationExpr creation =
                        (ObjectCreationExpr) variable.getInitializer().get();

                String typeName =
                        creation.getType().getNameAsString();

                String variableType =
                        variable.getType().toString();

                String suggestedType = null;
                String reason = null;

                // ArrayList used for frequent insertions/removals
                // at the beginning of the list.
                if (typeName.equals("ArrayList")) {

                    suggestedType = "LinkedList";

                    reason =
                            "ArrayList can be inefficient when frequent "
                            + "insertions or removals occur at the beginning "
                            + "or middle of the list. LinkedList may be "
                            + "more suitable for that access pattern.";
                }

                // HashMap when predictable sorted-key iteration
                // is required.
                else if (typeName.equals("HashMap")) {

                    suggestedType = "TreeMap";

                    reason =
                            "HashMap does not maintain sorted key order. "
                            + "TreeMap may be appropriate when sorted-key "
                            + "iteration is required.";
                }

                // LinkedList when frequent random access is required.
                else if (typeName.equals("LinkedList")) {

                    suggestedType = "ArrayList";

                    reason =
                            "LinkedList has slower indexed access. "
                            + "ArrayList may be more suitable when "
                            + "frequent random access is required.";
                }

                if (suggestedType == null) {
                    continue;
                }

                String originalCode =
                        variable.getType() + " " + variable.getNameAsString()
                        + " = " + creation + ";";

                String proposedCode =
                        suggestedType + " " + variable.getNameAsString()
                        + " = new " + suggestedType + "();";

                proposals.add(
                        new RefactoringProposal(
                                0,
                                getSmellName(),
                                originalCode,
                                proposedCode,
                                reason,
                                false
                        )
                );
            }

        } catch (Exception e) {

            System.out.println(
                    "Data structure analysis failed: " + e.getMessage()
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

        // This transformation requires checking the actual usage
        // of the collection before changing its implementation.
        // No automatic modification is performed in this version.

        return sourceCode;
    }
}
