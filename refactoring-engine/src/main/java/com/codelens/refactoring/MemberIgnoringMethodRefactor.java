package com.codelens.refactoring;

import com.github.javaparser.StaticJavaParser;
import com.github.javaparser.ast.CompilationUnit;
import com.github.javaparser.ast.body.MethodDeclaration;
import com.github.javaparser.ast.expr.FieldAccessExpr;
import com.github.javaparser.ast.expr.NameExpr;
import com.github.javaparser.ast.body.FieldDeclaration;
import com.github.javaparser.ast.body.ClassOrInterfaceDeclaration;

import java.util.ArrayList;
import java.util.List;

public class MemberIgnoringMethodRefactor
        implements CodeSmellRefactor {

    @Override
    public String getSmellName() {
        return "Member Ignoring Method";
    }

    @Override
    public List<RefactoringProposal> analyze(String sourceCode) {

        List<RefactoringProposal> proposals = new ArrayList<>();

        try {

            CompilationUnit cu =
                    StaticJavaParser.parse(sourceCode);

            List<ClassOrInterfaceDeclaration> classes =
                    cu.findAll(ClassOrInterfaceDeclaration.class);

            for (ClassOrInterfaceDeclaration classDeclaration
                    : classes) {

                if (classDeclaration.isInterface()) {
                    continue;
                }

                List<FieldDeclaration> fields =
                        classDeclaration.getFields();

                if (fields.isEmpty()) {
                    continue;
                }

                List<MethodDeclaration> methods =
                        classDeclaration.getMethods();

                for (MethodDeclaration method : methods) {

                    if (method.getBody().isEmpty()
                            || method.isStatic()
                            || method.isAbstract()) {
                        continue;
                    }

                    boolean usesMember = false;

                    for (FieldDeclaration field : fields) {

                        if (field.isStatic()) {
                            continue;
                        }

                        for (var variable : field.getVariables()) {

                            String fieldName =
                                    variable.getNameAsString();

                            boolean usesName =
                                    method.findAll(NameExpr.class)
                                            .stream()
                                            .anyMatch(name ->
                                                    name.getNameAsString()
                                                            .equals(fieldName));

                            boolean usesField =
                                    method.findAll(FieldAccessExpr.class)
                                            .stream()
                                            .anyMatch(access ->
                                                    access.getNameAsString()
                                                            .equals(fieldName)
                                                    && access.getScope()
                                                            .isThisExpr());

                            if (usesName || usesField) {
                                usesMember = true;
                                break;
                            }
                        }

                        if (usesMember) {
                            break;
                        }
                    }

                    if (!usesMember) {

                        String originalCode =
                                method.toString();

                        String proposedCode =
                                "Review whether this method should "
                                + "be declared static or moved to "
                                + "a more appropriate class.";

                        String explanation =
                                "Method '" + method.getNameAsString()
                                + "' does not directly reference "
                                + "the instance fields of its class. "
                                + "Review its dependencies before "
                                + "changing its declaration.";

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
            }

        } catch (Exception e) {

            System.out.println(
                    "Member ignoring method analysis failed: "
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

        // Changing a method to static or moving it
        // requires checking its dependencies and callers.

        return sourceCode;
    }
}