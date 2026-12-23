package com.facilityops.common;

import com.facilityops.exception.BusinessRuleException;
import java.util.Set;
import java.util.TreeSet;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

/**
 * Sort properties arrive from the query string and are appended to JPQL as text, so only
 * a fixed set of entity properties may be used. Anything else is rejected with HTTP 400.
 */
public final class PageableSupport {

    private PageableSupport() {
    }

    public static Pageable restrictSort(Pageable pageable, Set<String> allowedProperties) {
        for (Sort.Order order : pageable.getSort()) {
            if (!allowedProperties.contains(order.getProperty())) {
                throw BusinessRuleException.badRequest(
                        "Cannot sort by this field. Allowed: " + String.join(", ", new TreeSet<>(allowedProperties)));
            }
        }
        return pageable;
    }
}
