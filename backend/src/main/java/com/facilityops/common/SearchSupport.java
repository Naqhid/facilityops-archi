package com.facilityops.common;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Predicate;
import java.util.Locale;

/** Helpers for building case-insensitive "contains" search predicates. */
public final class SearchSupport {

    private static final char ESCAPE = '\\';

    private SearchSupport() {
    }

    public static boolean hasText(String value) {
        return value != null && !value.isBlank();
    }

    /** lower(expr) LIKE '%q%' with the LIKE wildcards (% _) in the user's text escaped. */
    public static Predicate containsIgnoreCase(CriteriaBuilder cb, Expression<String> expression, String text) {
        String escaped = text.trim().toLowerCase(Locale.ROOT)
                .replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
        return cb.like(cb.lower(expression), "%" + escaped + "%", ESCAPE);
    }
}
