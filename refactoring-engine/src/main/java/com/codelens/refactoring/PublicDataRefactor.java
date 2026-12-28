
package com.codelens.refactoring;

import com.github.javaparser.StaticJavaParser;
import com.github.javaparser.ast.CompilationUnit;
import com.github.javaparser.ast.body.ClassOrInterfaceDeclaration;
import com.github.javaparser.ast.body.FieldDeclaration;
import com.github.javaparser.ast.body.MethodDeclaration;
import com.github.javaparser.ast.body.VariableDeclarator;
import com.github.javaparser.ast.Modifier;

import java.util.ArrayList;
import java.util.List;

public class PublicDataRefactor implements CodeSmellRefactor {

    @Override
    public String getSmellName() {
        return "Public Data";
    }

    @Override
    public List<RefactoringProposal> analyze(String sourceCode) {

        List<RefactoringProposal> proposals = new ArrayList<>();

        try {
            CompilationUnit cu = StaticJavaParser.parse(sourceCode);

            for (ClassOrInterfaceDeclaration clazz :
                    cu.findAll(ClassOrInterfaceDeclaration.class)) {

                for (FieldDeclaration field : clazz.getFields()) {

                    if (!field.isPublic() || field.isStatic()) {
                        continue;
                    }

                    for (VariableDeclarator variable : field.getVariables()) {

                        String fieldName = variable.getNameAsString();
                        String fieldType = variable.getType().toString();

                        String proposedCode =
                                "private " + fieldType + " " + fieldName + ";";

                        String explanation =
                                "The public field '" + fieldName
                                + "' exposes internal class data. "
                                + "Make it private and provide appropriate "
                                + "getter and setter methods.";

                        proposals.add(new RefactoringProposal(
                                0,
                                getSmellName(),
                                field.toString(),
                                proposedCode,
                                explanation,
                                true
                        ));
                    }
                }
            }

        } catch (Exception e) {
            System.err.println(
                    "Public Data analysis failed: " + e.getMessage()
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
            CompilationUnit cu = StaticJavaParser.parse(sourceCode);

            for (ClassOrInterfaceDeclaration clazz :
                    cu.findAll(ClassOrInterfaceDeclaration.class)) {

                for (FieldDeclaration field : clazz.getFields()) {

                    if (!field.isPublic() || field.isStatic()) {
                        continue;
                    }

                    if (!field.toString().equals(proposal.getOriginalCode())) {
                        continue;
                    }

                    field.removeModifier(Modifier.Keyword.PUBLIC);
                    field.addModifier(Modifier.Keyword.PRIVATE);

                    for (VariableDeclarator variable : field.getVariables()) {

                        String fieldName = variable.getNameAsString();
                        String fieldType = variable.getType().toString();

                        String capitalizedName =
                                Character.toUpperCase(fieldName.charAt(0))
                                + fieldName.substring(1);

                        String getterName = "get" + capitalizedName;
                        String setterName = "set" + capitalizedName;

                        boolean getterExists = false;

                        for (MethodDeclaration method :
                                clazz.getMethodsByName(getterName)) {

                            if (method.getParameters().isEmpty()) {
                                getterExists = true;
                                break;
                            }
                        }

                        if (!getterExists) {
                            String getterCode =
                                    "public " + fieldType + " "
                                    + getterName + "() { return "
                                    + fieldName + "; }";

                            clazz.addMember(
                                    StaticJavaParser.parseBodyDeclaration(
                                            getterCode
                                    )
                            );
                        }

                        if (!field.isFinal()) {

                            boolean setterExists = false;

                            for (MethodDeclaration method :
                                    clazz.getMethodsByName(setterName)) {

                                if (method.getParameters().size() == 1
                                        && method.getParameter(0)
                                        .getType().toString()
                                        .equals(fieldType)) {

                                    setterExists = true;
                                    break;
                                }
                            }

                            if (!setterExists) {
                                String setterCode =
                                        "public void " + setterName
                                        + "(" + fieldType + " " + fieldName
                                        + ") { this." + fieldName
                                        + " = " + fieldName + "; }";

                                clazz.addMember(
                                        StaticJavaParser.parseBodyDeclaration(
                                                setterCode
                                        )
                                );
                            }
                        }
                    }
                }
            }

            return cu.toString();

        } catch (Exception e) {
            System.err.println(
                    "Public Data refactoring failed: " + e.getMessage()
            );
        }

        return sourceCode;
    }

    public static void main(String[] args) {

        try {
            if (args.length == 0) {
                System.out.println("Please provide a Java file path.");
                return;
            }

            java.nio.file.Path inputPath =
                    java.nio.file.Path.of(args[0]);

            String sourceCode =
                    java.nio.file.Files.readString(inputPath);

            PublicDataRefactor refactor =
                    new PublicDataRefactor();

            List<RefactoringProposal> proposals =
                    refactor.analyze(sourceCode);

            System.out.println(
                    "Detected proposals: " + proposals.size()
            );

            RefactoringManager manager =
                    new RefactoringManager();

            for (RefactoringProposal proposal : proposals) {
                if (manager.requestApproval(proposal)) {
                    sourceCode = refactor.apply(sourceCode, proposal);
                }
            }

            String fileName =
                    inputPath.getFileName().toString();

            String outputFileName =
                    fileName.replace(".java", "_Refactored.java");

            java.nio.file.Path outputPath =
                    inputPath.resolveSibling(outputFileName);

            java.nio.file.Files.writeString(outputPath, sourceCode);

            System.out.println("\n===== REFACTORING COMPLETE =====");
            System.out.println("Output saved to: " + outputPath);

        } catch (Exception e) {
            System.out.println(
                    "Refactoring failed: " + e.getMessage()
            );

            e.printStackTrace();
        }
    }
}
