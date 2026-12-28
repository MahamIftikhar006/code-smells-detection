
package com.codelens.refactoring;

import com.github.javaparser.StaticJavaParser;
import com.github.javaparser.ast.CompilationUnit;
import com.github.javaparser.ast.body.ClassOrInterfaceDeclaration;

import java.util.ArrayList;
import java.util.List;

public class LeakingInnerClassRefactor implements CodeSmellRefactor {

    @Override
    public String getSmellName() {
        return "Leaking Inner Class";
    }

    @Override
    public List<RefactoringProposal> analyze(String sourceCode) {

        List<RefactoringProposal> proposals = new ArrayList<>();

        try {

            CompilationUnit cu =
                    StaticJavaParser.parse(sourceCode);

            for (ClassOrInterfaceDeclaration innerClass :
                    cu.findAll(ClassOrInterfaceDeclaration.class)) {

                // Only consider nested classes.
                if (innerClass.getParentNode().isEmpty()
                        || !(innerClass.getParentNode().get()
                        instanceof ClassOrInterfaceDeclaration)) {
                    continue;
                }

                // Ignore private inner classes.
                if (innerClass.isPrivate()) {
                    continue;
                }

                String originalCode = innerClass.toString();

                String proposedCode =
                        "Make the inner class private or static, "
                        + "or move it to a separate top-level class "
                        + "after checking its external usage.";

                String explanation =
                        "The nested class '"
                        + innerClass.getNameAsString()
                        + "' is not private. Its visibility may expose "
                        + "implementation details of the outer class. "
                        + "Review its usage before restricting access.";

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
                    "Inner class analysis failed: " + e.getMessage()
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

        // Visibility changes require checking references outside
        // the enclosing class. No automatic change is performed.

        return sourceCode;
    }
}
