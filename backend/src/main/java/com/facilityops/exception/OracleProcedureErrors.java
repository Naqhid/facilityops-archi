package com.facilityops.exception;

import java.sql.SQLException;
import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;

/**
 * Converts errors raised by our PL/SQL procedures (RAISE_APPLICATION_ERROR, codes -20001 to -20032,
 * listed at the top of database/04_procedures.sql) into API exceptions.
 * Any other database error is returned unchanged and handled by GlobalExceptionHandler.
 */
public final class OracleProcedureErrors {

    private OracleProcedureErrors() {
    }

    public static RuntimeException translate(DataAccessException ex) {
        SQLException sql = findSqlException(ex);
        if (sql == null || sql.getErrorCode() < 20000 || sql.getErrorCode() > 20999) {
            return ex;
        }
        int code = sql.getErrorCode();
        return new BusinessRuleException(statusFor(code), extractMessage(sql.getMessage(), code));
    }

    private static HttpStatus statusFor(int code) {
        return switch (code) {
            // 20002 building, 20010 asset, 20020 request, 20030 work order: not found
            case 20002, 20010, 20020, 20030 -> HttpStatus.NOT_FOUND;
            // 20004 duplicate asset code, 20011 asset not available, 20014 no active assignment,
            // 20021 request not OPEN, 20022 work order exists, 20031 work order not completable
            case 20004, 20011, 20014, 20021, 20022, 20031 -> HttpStatus.CONFLICT;
            // 20001 invalid input, 20003 room not in building, 20005 constraint, 20012 employee,
            // 20015 return date, 20023 technician, 20024 description, 20032 cost
            default -> HttpStatus.BAD_REQUEST;
        };
    }

    /** Oracle message looks like "ORA-20004: text\nORA-06512: at ...". Keep only "text". */
    private static String extractMessage(String raw, int code) {
        if (raw == null) {
            return "The database rejected the operation";
        }
        String marker = "ORA-" + code + ": ";
        int start = raw.indexOf(marker);
        String text = start >= 0 ? raw.substring(start + marker.length()) : raw;
        int end = text.indexOf('\n');
        return (end >= 0 ? text.substring(0, end) : text).trim();
    }

    private static SQLException findSqlException(Throwable throwable) {
        Throwable current = throwable;
        while (current != null) {
            if (current instanceof SQLException sql) {
                return sql;
            }
            if (current.getCause() == current) {
                break;
            }
            current = current.getCause();
        }
        return null;
    }
}
