
package com.codelens.refactoring;

import com.github.javaparser.StaticJavaParser;
import com.github.javaparser.ast.CompilationUnit;
import com.github.javaparser.ast.expr.ObjectCreationExpr;
import com.github.javaparser.ast.expr.VariableDeclarationExpr;
import com.github.javaparser.ast.expr.MethodCallExpr;

import java.util.ArrayList;
import java.util.List;

public class UnclosedClosableRefactor implements CodeSmellRefactor {

    @Override
    public String getSmellName() {
        return "Unclosed Closable";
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

                if (!isClosableType(typeName)) {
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

                boolean closeFound = cu.findAll(MethodCallExpr.class)
                        .stream()
                        .anyMatch(call ->
                                call.getNameAsString().equals("close")
                                && call.getScope().isPresent()
                                && call.getScope().get().toString()
                                        .equals(variableName)
                        );

                if (closeFound) {
                    continue;
                }

                String originalCode = declaration.toString();

                String proposedCode =
                        "Use try-with-resources to ensure that "
                        + variableName + " is closed automatically.";

                String explanation =
                        "The resource '" + variableName
                        + "' has no detected close() call. "
                        + "Unclosed resources may cause resource leaks. "
                        + "Consider using try-with-resources.";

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
                    "Closable analysis failed: " + e.getMessage()
            );
        }

        return proposals;
    }

    private boolean isClosableType(String typeName) {

        return typeName.equals("FileInputStream")
                || typeName.equals("FileOutputStream")
                || typeName.equals("BufferedReader")
                || typeName.equals("BufferedWriter")
                || typeName.equals("FileReader")
                || typeName.equals("FileWriter")
                || typeName.equals("Scanner")
                || typeName.equals("Connection")
                || typeName.equals("Statement")
                || typeName.equals("PreparedStatement")
                || typeName.equals("ResultSet");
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

        // Converting to try-with-resources requires checking
        // resource scope and exception handling.
        // No automatic transformation is performed yet.

        return sourceCode;
    }
}
