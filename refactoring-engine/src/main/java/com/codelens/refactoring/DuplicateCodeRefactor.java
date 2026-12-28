package com.codelens.refactoring;

import com.github.javaparser.StaticJavaParser;
import com.github.javaparser.ast.CompilationUnit;
import com.github.javaparser.ast.body.MethodDeclaration;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class DuplicateCodeRefactor implements CodeSmellRefactor {

    @Override
    public String getSmellName() {
        return "Duplicate Code";
    }

    @Override
    public List<RefactoringProposal> analyze(String sourceCode) {

        List<RefactoringProposal> proposals = new ArrayList<>();

        try {

            CompilationUnit cu =
                    StaticJavaParser.parse(sourceCode);

            List<MethodDeclaration> methods =
                    cu.findAll(MethodDeclaration.class);

            Map<String, MethodDeclaration> methodBodies =
                    new HashMap<>();

            for (MethodDeclaration method : methods) {

                if (method.getBody().isEmpty()) {
                    continue;
                }

                String normalizedBody =
                        method.getBody().get().toString()
                                .replaceAll("\\s+", " ")
                                .trim();

                if (normalizedBody.isEmpty()) {
                    continue;
                }

                if (methodBodies.containsKey(normalizedBody)) {

                    MethodDeclaration originalMethod =
                            methodBodies.get(normalizedBody);

                    String originalCode =
                            method.toString();

                    String proposedCode =
                            "Consider extracting the common logic "
                            + "into a shared method and reusing it "
                            + "where appropriate.";

                    String explanation =
                            "Method '" + method.getNameAsString()
                            + "' has a body identical to method '"
                            + originalMethod.getNameAsString()
                            + "'. Duplicated logic can increase "
                            + "maintenance effort.";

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

                } else {

                    methodBodies.put(normalizedBody, method);
                }
            }

        } catch (Exception e) {

            System.out.println(
                    "Duplicate code analysis failed: " + e.getMessage()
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

        // Extracting duplicate code requires checking method
        // parameters, return types, class dependencies,
        // and all method calls.
        // Therefore, this class provides assisted suggestions only.

        return sourceCode;
    }
}