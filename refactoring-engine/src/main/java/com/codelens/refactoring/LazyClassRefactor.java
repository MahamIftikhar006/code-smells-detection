package com.codelens.refactoring;

import com.github.javaparser.StaticJavaParser;
import com.github.javaparser.ast.CompilationUnit;
import com.github.javaparser.ast.body.ClassOrInterfaceDeclaration;
import com.github.javaparser.ast.body.MethodDeclaration;
import com.github.javaparser.ast.body.FieldDeclaration;

import java.util.ArrayList;
import java.util.List;

public class LazyClassRefactor implements CodeSmellRefactor {

    @Override
    public String getSmellName() {
        return "Lazy Class";
    }

    @Override
    public List<RefactoringProposal> analyze(String sourceCode) {

        List<RefactoringProposal> proposals = new ArrayList<>();

        try {

            CompilationUnit cu =
                    StaticJavaParser.parse(sourceCode);

            List<ClassOrInterfaceDeclaration> classes =
                    cu.findAll(ClassOrInterfaceDeclaration.class);

            for (ClassOrInterfaceDeclaration classDeclaration : classes) {

                if (classDeclaration.isInterface()) {
                    continue;
                }

                // Count methods declared in this class.
                List<MethodDeclaration> methods =
                        classDeclaration.getMethods();

                // Count fields declared in this class.
                List<FieldDeclaration> fields =
                        classDeclaration.getFields();

                int methodCount = methods.size();
                int fieldCount = fields.size();

                // Ignore classes with constructors only or no members.
                if (methodCount > 2 || fieldCount > 2) {
                    continue;
                }

                if (methodCount == 0 && fieldCount == 0) {
                    continue;
                }

                String originalCode =
                        classDeclaration.toString();

                String proposedCode =
                        "Review whether this class can be merged "
                        + "into a related class or removed if unnecessary.";

                String explanation =
                        "Class '" + classDeclaration.getNameAsString()
                        + "' has only " + methodCount
                        + " method(s) and " + fieldCount
                        + " field(s). It may have limited responsibility. "
                        + "Check its actual role before merging or removing it.";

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
                    "Lazy class analysis failed: " + e.getMessage()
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

        // Merging or removing a class requires project-wide
        // dependency and responsibility analysis.
        // Therefore, this class only provides suggestions.

        return sourceCode;
    }
}