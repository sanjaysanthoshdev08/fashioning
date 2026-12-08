package com.fashioning.common.error;

import java.time.Instant;
import java.util.List;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;

import tools.jackson.databind.ObjectMapper;

/** Builds {@link ApiError} bodies, and writes them directly for code that runs outside Spring MVC (security filters). */
@Component
public class ApiErrors {

    private final ObjectMapper objectMapper;

    public ApiErrors(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
    }

    public static ApiError build(HttpStatus status, String code, String message, String path,
            List<ApiError.FieldError> fieldErrors) {
        return new ApiError(status.value(), status.getReasonPhrase(), code, message, path, Instant.now(),
                fieldErrors == null || fieldErrors.isEmpty() ? null : fieldErrors);
    }

    public void write(HttpServletRequest request, HttpServletResponse response, HttpStatus status, String code,
            String message) throws java.io.IOException {
        response.setStatus(status.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        objectMapper.writeValue(response.getOutputStream(),
                build(status, code, message, request.getRequestURI(), null));
    }
}
