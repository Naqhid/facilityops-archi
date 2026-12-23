package com.facilityops.exception;

import com.facilityops.common.ApiError;
import com.fasterxml.jackson.databind.exc.InvalidFormatException;
import jakarta.servlet.http.HttpServletRequest;
import java.sql.SQLException;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.stream.Collectors;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.mapping.PropertyReferenceException;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.ServletWebRequest;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;

/**
 * Converts every exception into the {@link ApiError} JSON shape.
 * Extends ResponseEntityExceptionHandler so Spring MVC's own exceptions
 * (405, 415, 404 for unknown URLs, malformed JSON) use the same shape.
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

    @ExceptionHandler(ResourceNotFoundException.class)
    public ResponseEntity<ApiError> handleNotFound(ResourceNotFoundException ex, HttpServletRequest req) {
        return build(HttpStatus.NOT_FOUND, ex.getMessage(), req);
    }

    @ExceptionHandler(BusinessRuleException.class)
    public ResponseEntity<ApiError> handleBusinessRule(BusinessRuleException ex, HttpServletRequest req) {
        return build(ex.getStatus(), ex.getMessage(), req);
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ApiError> handleAuthentication(AuthenticationException ex, HttpServletRequest req) {
        // Same message for unknown user, wrong password and disabled account.
        return build(HttpStatus.UNAUTHORIZED, "Invalid username or password", req);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ApiError> handleAccessDenied(AccessDeniedException ex, HttpServletRequest req) {
        return build(HttpStatus.FORBIDDEN, "You do not have permission to perform this action", req);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<ApiError> handleTypeMismatch(MethodArgumentTypeMismatchException ex, HttpServletRequest req) {
        return build(HttpStatus.BAD_REQUEST, "Invalid value for parameter '" + ex.getName() + "'", req);
    }

    @ExceptionHandler(PropertyReferenceException.class)
    public ResponseEntity<ApiError> handleBadSort(PropertyReferenceException ex, HttpServletRequest req) {
        return build(HttpStatus.BAD_REQUEST, "Invalid sort field: " + ex.getPropertyName(), req);
    }

    /** Translates Oracle constraint errors (ORA-00001, 02290, 02291, 02292) into friendly messages. */
    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ApiError> handleDataIntegrity(DataIntegrityViolationException ex, HttpServletRequest req) {
        return switch (oracleErrorCode(ex)) {
            case 1 -> build(HttpStatus.CONFLICT, "A record with the same unique value already exists", req);
            case 2292 -> build(HttpStatus.CONFLICT,
                    "This record cannot be deleted because other records depend on it", req);
            case 2291 -> build(HttpStatus.BAD_REQUEST, "A referenced record does not exist", req);
            case 2290 -> build(HttpStatus.BAD_REQUEST, "A value violates a data rule", req);
            default -> {
                log.warn("Data integrity violation", ex);
                yield build(HttpStatus.CONFLICT, "The operation violates a data integrity rule", req);
            }
        };
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ApiError> handleUnexpected(Exception ex, HttpServletRequest req) {
        log.error("Unhandled exception on {}", req.getRequestURI(), ex);
        return build(HttpStatus.INTERNAL_SERVER_ERROR, "An unexpected error occurred", req);
    }

    // ----- Spring MVC standard exceptions ---------------------------------

    @Override
    protected ResponseEntity<Object> handleMethodArgumentNotValid(
            MethodArgumentNotValidException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        Map<String, String> errors = new LinkedHashMap<>();
        ex.getBindingResult().getFieldErrors()
                // A binding failure (for example an unknown enum value in a query parameter) has a technical
                // default message that names Java classes, so a plain message is returned instead.
                .forEach(fe -> errors.putIfAbsent(fe.getField(),
                        fe.isBindingFailure() ? "Invalid value" : fe.getDefaultMessage()));
        return ResponseEntity.badRequest().body(ApiError.validation(path(request), errors));
    }

    /** Names the offending field, and lists allowed values when an enum value is wrong. */
    @Override
    protected ResponseEntity<Object> handleHttpMessageNotReadable(
            HttpMessageNotReadableException ex, HttpHeaders headers, HttpStatusCode status, WebRequest request) {
        String message = "Malformed or unreadable request body";
        if (ex.getCause() instanceof InvalidFormatException invalid && invalid.getTargetType() != null) {
            String field = "value";
            if (!invalid.getPath().isEmpty()) {
                String name = invalid.getPath().get(invalid.getPath().size() - 1).getFieldName();
                if (name != null) {
                    field = name;
                }
            }
            message = "Invalid value for '" + field + "'";
            if (invalid.getTargetType().isEnum()) {
                message += ". Allowed values: " + Arrays.stream(invalid.getTargetType().getEnumConstants())
                        .map(Object::toString).collect(Collectors.joining(", "));
            }
        }
        return new ResponseEntity<>(ApiError.of(HttpStatus.BAD_REQUEST, message, path(request)),
                headers, HttpStatus.BAD_REQUEST);
    }

    @Override
    protected ResponseEntity<Object> handleExceptionInternal(
            Exception ex, Object body, HttpHeaders headers, HttpStatusCode statusCode, WebRequest request) {
        HttpStatus status = HttpStatus.valueOf(statusCode.value());
        if (status.is5xxServerError()) {
            log.error("Server error on {}", path(request), ex);
        }
        String message = status == HttpStatus.BAD_REQUEST ? "Invalid request" : status.getReasonPhrase();
        return new ResponseEntity<>(ApiError.of(status, message, path(request)), headers, statusCode);
    }

    // ----- helpers ----------------------------------------------------------

    private static ResponseEntity<ApiError> build(HttpStatus status, String message, HttpServletRequest req) {
        return ResponseEntity.status(status).body(ApiError.of(status, message, req.getRequestURI()));
    }

    private static String path(WebRequest request) {
        return request instanceof ServletWebRequest swr ? swr.getRequest().getRequestURI() : "";
    }

    private static int oracleErrorCode(Throwable throwable) {
        Throwable current = throwable;
        while (current != null) {
            if (current instanceof SQLException sql) {
                return sql.getErrorCode();
            }
            if (current.getCause() == current) {
                break;
            }
            current = current.getCause();
        }
        return 0;
    }
}
