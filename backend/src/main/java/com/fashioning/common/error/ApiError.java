package com.fashioning.common.error;

import java.time.Instant;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonInclude;

/**
 * The single JSON error format used by every error response, for example:
 * <pre>{"status":400,"error":"Bad Request","code":"VALIDATION_FAILED","message":"...","path":"/api/v1/...","timestamp":"...","fieldErrors":[...]}</pre>
 */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record ApiError(
        int status,
        String error,
        String code,
        String message,
        String path,
        Instant timestamp,
        List<FieldError> fieldErrors) {

    public record FieldError(String field, String message) {
    }
}
