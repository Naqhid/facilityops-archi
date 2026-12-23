package com.facilityops.common;

import com.facilityops.exception.BusinessRuleException;
import java.util.ArrayList;
import java.util.List;

/**
 * Collects the dependent records that block an operation (delete, move) and fails with
 * HTTP 409 and a readable message such as:
 * "Cannot delete building HQ: it still has 4 floor(s), 15 asset(s)."
 * The database foreign keys remain the last line of defence (see GlobalExceptionHandler).
 */
public final class DependencyCheck {

    private final List<String> found = new ArrayList<>();

    public DependencyCheck add(long count, String label) {
        if (count > 0) {
            found.add(count + " " + label + "(s)");
        }
        return this;
    }

    public void failIfAny(String action) {
        if (!found.isEmpty()) {
            throw BusinessRuleException.conflict("Cannot " + action + ": it still has " + String.join(", ", found) + ".");
        }
    }
}
