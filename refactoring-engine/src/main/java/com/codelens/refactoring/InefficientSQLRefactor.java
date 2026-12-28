package com.codelens.refactoring;

import com.github.javaparser.StaticJavaParser;
import com.github.javaparser.ast.CompilationUnit;
import com.github.javaparser.ast.expr.StringLiteralExpr;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public class InefficientSQLRefactor implements CodeSmellRefactor {

    @Override
    public String getSmellName() {
        return "Inefficient SQL Query";
    }

    @Override
    public List<RefactoringProposal> analyze(String sourceCode) {

        List<RefactoringProposal> proposals = new ArrayList<>();

        try {

            CompilationUnit cu =
                    StaticJavaParser.parse(sourceCode);

            List<StringLiteralExpr> stringLiterals =
                    cu.findAll(StringLiteralExpr.class);

            for (StringLiteralExpr literal : stringLiterals) {

                String query = literal.asString();

                String normalizedQuery =
                        query.toLowerCase(Locale.ROOT);

                if (!looksLikeSQL(normalizedQuery)) {
                    continue;
                }

                List<String> issues =
                        findSQLIssues(normalizedQuery);

                if (issues.isEmpty()) {
                    continue;
                }

                String explanation =
                        "Potential SQL performance issues detected: "
                        + String.join("; ", issues)
                        + ". Review the query and database execution plan.";

                String proposedCode =
                        "Review and optimize this SQL query. "
                        + "Consider appropriate indexing, selecting only "
                        + "required columns, and avoiding unnecessary "
                        + "subqueries or repeated database operations.";

                proposals.add(
                        new RefactoringProposal(
                                0,
                                getSmellName(),
                                literal.toString(),
                                proposedCode,
                                explanation,
                                false
                        )
                );
            }

        } catch (Exception e) {

            System.out.println(
                    "SQL query analysis failed: " + e.getMessage()
            );
        }

        return proposals;
    }

    private boolean looksLikeSQL(String query) {

        return query.contains("select ")
                || query.contains("update ")
                || query.contains("delete ")
                || query.contains("insert ");
    }

    private List<String> findSQLIssues(String query) {

        List<String> issues = new ArrayList<>();

        // Check for SELECT *
        if (query.contains("select *")) {
            issues.add("SELECT * retrieves all columns");
        }

        // Check for leading wildcard in LIKE
        if (query.contains(" like '%")) {
            issues.add(
                    "Leading wildcard in LIKE may prevent index usage"
            );
        }

        // Check for OR conditions
        if (query.contains(" or ")) {
            issues.add(
                    "OR conditions may affect index usage"
            );
        }

        // Check for multiple SELECT statements
        int firstSelect = query.indexOf("select");

        if (firstSelect != -1
                && query.indexOf("select", firstSelect + 6) != -1) {

            issues.add(
                    "Multiple SELECT statements may indicate a nested query"
            );
        }

        // Check for ORDER BY without LIMIT
        if (query.contains("order by")
                && !query.contains("limit")) {

            issues.add(
                    "ORDER BY without LIMIT may sort more rows than needed"
            );
        }

        return issues;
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

        /*
         * SQL optimization requires information such as:
         * - Database schema
         * - Existing indexes
         * - Query execution plans
         * - Application requirements
         *
         * Therefore, this class provides assisted suggestions
         * instead of automatically modifying SQL queries.
         */

        return sourceCode;
    }
}