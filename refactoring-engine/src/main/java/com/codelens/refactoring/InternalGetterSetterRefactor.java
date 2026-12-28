
package com.codelens.refactoring;

import com.github.javaparser.StaticJavaParser;
import com.github.javaparser.ast.CompilationUnit;
import com.github.javaparser.ast.body.ClassOrInterfaceDeclaration;
import com.github.javaparser.ast.body.FieldDeclaration;
import com.github.javaparser.ast.body.MethodDeclaration;
import com.github.javaparser.ast.expr.MethodCallExpr;
import com.github.javaparser.ast.expr.AssignExpr;
import com.github.javaparser.ast.expr.FieldAccessExpr;
import com.github.javaparser.ast.expr.ThisExpr;
import com.github.javaparser.ast.expr.Expression;
import com.github.javaparser.ast.stmt.ExpressionStmt;

import java.util.ArrayList;
import java.util.List;
import java.nio.file.Files;
import java.nio.file.Path;

public class InternalGetterSetterRefactor
        implements CodeSmellRefactor {

    @Override
    public String getSmellName() {
        return "Internal Getter and Setter";
    }

    // Identify the field represented by a getter or setter call.
    private static String getFieldName(MethodCallExpr call) {

        String methodName = call.getNameAsString();

        if (methodName.startsWith("get")
                && methodName.length() > 3
                && call.getArguments().isEmpty()) {

            return Character.toLowerCase(methodName.charAt(3))
                    + methodName.substring(4);
        }

        if (methodName.startsWith("set")
                && methodName.length() > 3
                && call.getArguments().size() == 1) {

            return Character.toLowerCase(methodName.charAt(3))
                    + methodName.substring(4);
        }

        return null;
    }

    // Find a field inside the class.
    private static FieldDeclaration findField(
            ClassOrInterfaceDeclaration clazz,
            String fieldName) {

        for (FieldDeclaration field : clazz.getFields()) {

            boolean found = field.getVariables().stream()
                    .anyMatch(variable ->
                            variable.getNameAsString().equals(fieldName));

            if (found) {
                return field;
            }
        }

        return null;
    }

    // Check whether a getter/setter call can be refactored.
    private static boolean isEligible(
            ClassOrInterfaceDeclaration clazz,
            MethodDeclaration method,
            MethodCallExpr call) {

        if (call.getScope().isPresent()) {
            return false;
        }

        String methodName = call.getNameAsString();

        String fieldName = getFieldName(call);

        if (fieldName == null) {
            return false;
        }

        FieldDeclaration field = findField(clazz, fieldName);

        if (field == null || field.isStatic()) {
            return false;
        }

        // Do not change the getter/setter implementation itself.
        if (method.getNameAsString().equals(methodName)) {
            return false;
        }

        // Setter calls must be standalone statements.
        if (methodName.startsWith("set")
                && !(call.getParentNode().orElse(null)
                instanceof ExpressionStmt)) {
            return false;
        }

        // Final fields cannot be reassigned.
        if (methodName.startsWith("set") && field.isFinal()) {
            return false;
        }

        return true;
    }

    @Override
    public List<RefactoringProposal> analyze(String sourceCode) {

        List<RefactoringProposal> proposals = new ArrayList<>();

        try {

            CompilationUnit cu =
                    StaticJavaParser.parse(sourceCode);

            for (ClassOrInterfaceDeclaration clazz :
                    cu.findAll(ClassOrInterfaceDeclaration.class)) {

                for (MethodDeclaration method : clazz.getMethods()) {

                    for (MethodCallExpr call :
                            method.findAll(MethodCallExpr.class)) {

                        if (!isEligible(clazz, method, call)) {
                            continue;
                        }

                        String methodName = call.getNameAsString();

                        String fieldName = getFieldName(call);

                        String proposedCode;

                        if (methodName.startsWith("get")) {

                            proposedCode = "this." + fieldName;

                        } else {

                            proposedCode = "this." + fieldName
                                    + " = " + call.getArgument(0);
                        }

                        String explanation =
                                "The internal method call '" + call
                                + "' accesses a field through an unnecessary "
                                + "getter or setter. Direct field access "
                                + "can simplify the code.";

                        proposals.add(
                                new RefactoringProposal(
                                        0,
                                        getSmellName(),
                                        call.toString(),
                                        proposedCode,
                                        explanation,
                                        true
                                )
                        );
                    }
                }
            }

        } catch (Exception e) {

            System.out.println(
                    "Internal Getter and Setter analysis failed: "
                    + e.getMessage()
            );
        }

        return proposals;
    }

    @Override
    public String apply(
            String sourceCode,
            RefactoringProposal proposal) {

        if (proposal == null || !proposal.isApproved()) {
            return sourceCode;
        }

        try {

            CompilationUnit cu =
                    StaticJavaParser.parse(sourceCode);

            for (ClassOrInterfaceDeclaration clazz :
                    cu.findAll(ClassOrInterfaceDeclaration.class)) {

                for (MethodDeclaration method : clazz.getMethods()) {

                    for (MethodCallExpr call :
                            method.findAll(MethodCallExpr.class)) {

                        if (!isEligible(clazz, method, call)) {
                            continue;
                        }

                        if (!call.toString().equals(
                                proposal.getOriginalCode())) {
                            continue;
                        }

                        String methodName = call.getNameAsString();

                        String fieldName = getFieldName(call);

                        if (methodName.startsWith("get")) {

                            call.replace(
                                    new FieldAccessExpr(
                                            new ThisExpr(),
                                            fieldName
                                    )
                            );

                        } else if (methodName.startsWith("set")) {

                            Expression argument =
                                    call.getArgument(0).clone();

                            call.replace(
                                    new AssignExpr(
                                            new FieldAccessExpr(
                                                    new ThisExpr(),
                                                    fieldName
                                            ),
                                            argument,
                                            AssignExpr.Operator.ASSIGN
                                    )
                            );
                        }

                        return cu.toString();
                    }
                }
            }

        } catch (Exception e) {

            System.out.println(
                    "Internal Getter and Setter refactoring failed: "
                    + e.getMessage()
            );
        }

        return sourceCode;
    }

    // Standalone testing.
    public static void main(String[] args) {

        try {

            if (args.length == 0) {
                System.out.println("Please provide a Java file path.");
                return;
            }

            Path inputPath = Path.of(args[0]);

            String sourceCode =
                    Files.readString(inputPath);

            InternalGetterSetterRefactor refactor =
                    new InternalGetterSetterRefactor();

            List<RefactoringProposal> proposals =
                    refactor.analyze(sourceCode);

            System.out.println(
                    "\n===== INTERNAL GETTER AND SETTER ANALYSIS ====="
            );

            System.out.println(
                    "Total detected calls: " + proposals.size()
            );

            if (proposals.isEmpty()) {
                System.out.println("No refactoring opportunities found.");
                return;
            }

            RefactoringManager manager =
                    new RefactoringManager();

            int refactoredCalls = 0;

            for (RefactoringProposal proposal : proposals) {

                if (manager.requestApproval(proposal)) {

                    sourceCode =
                            refactor.apply(sourceCode, proposal);

                    refactoredCalls++;
                }
            }

            String fileName =
                    inputPath.getFileName().toString();

            String outputFileName =
                    fileName.replace(".java", "_Refactored.java");

            Path outputPath =
                    inputPath.resolveSibling(outputFileName);

            Files.writeString(outputPath, sourceCode);

            System.out.println(
                    "\n===== REFACTORING COMPLETE ====="
            );

            System.out.println(
                    "Approved and applied proposals: "
                    + refactoredCalls
            );

            System.out.println(
                    "Output saved to: " + outputPath
            );

        } catch (Exception e) {

            System.out.println(
                    "Refactoring failed: " + e.getMessage()
            );

            e.printStackTrace();
        }
    }
}
