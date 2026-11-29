package com.company.management.common;

import com.company.management.common.dto.ErrorResponse;
import com.company.management.common.exception.ErrorCounter;
import com.company.management.common.exception.GlobalExceptionHandler;
import com.company.management.common.exception.TooManyRequestsException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.security.authentication.InternalAuthenticationServiceException;
import org.springframework.web.HttpMediaTypeNotAcceptableException;
import org.springframework.web.HttpMediaTypeNotSupportedException;
import org.springframework.web.bind.ServletRequestBindingException;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class GlobalExceptionHandlerTest {

    private final ErrorCounter errorCounter = new ErrorCounter();
    private final GlobalExceptionHandler handler = new GlobalExceptionHandler(errorCounter);
    private final MockHttpServletRequest request = new MockHttpServletRequest("POST", "/api/users/me");

    @Test
    void unsupportedMediaTypeIs415AndNotCountedAsServerError() {
        var ex = new HttpMediaTypeNotSupportedException(MediaType.TEXT_PLAIN, List.of(MediaType.APPLICATION_JSON));

        ResponseEntity<ErrorResponse> response = handler.handleGeneric(ex, request);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.UNSUPPORTED_MEDIA_TYPE);
        assertThat(response.getBody().getStatus()).isEqualTo(415);
        assertThat(response.getBody().getError()).isEqualTo("Unsupported Media Type");
        assertThat(response.getBody().getMessage()).isNotBlank();
        assertThat(response.getBody().getPath()).isEqualTo("/api/users/me");
        assertThat(response.getHeaders().getAccept()).contains(MediaType.APPLICATION_JSON);
        assertThat(errorCounter.get()).isZero();
    }

    @Test
    void requestBindingErrorIs400() {
        ResponseEntity<ErrorResponse> response =
                handler.handleGeneric(new ServletRequestBindingException("Missing request header 'X-Test'"), request);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(errorCounter.get()).isZero();
    }

    @Test
    void notAcceptableIs406WithoutBody() {
        ResponseEntity<ErrorResponse> response =
                handler.handleGeneric(new HttpMediaTypeNotAcceptableException(List.of(MediaType.APPLICATION_JSON)), request);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_ACCEPTABLE);
        assertThat(response.getBody()).isNull();
        assertThat(errorCounter.get()).isZero();
    }

    @Test
    void responseStatusExceptionKeepsItsStatusAndReason() {
        ResponseEntity<ErrorResponse> response =
                handler.handleGeneric(new ResponseStatusException(HttpStatus.NOT_FOUND, "Task not found"), request);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(response.getBody().getMessage()).isEqualTo("Task not found");
        assertThat(errorCounter.get()).isZero();
    }

    @Test
    void unexpectedExceptionIs500AndCounted() {
        ResponseEntity<ErrorResponse> response = handler.handleGeneric(new IllegalStateException("boom"), request);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
        assertThat(response.getBody().getMessage()).isEqualTo("An unexpected error occurred");
        assertThat(errorCounter.get()).isEqualTo(1);
    }

    @Test
    void frameworkServerErrorIsCounted() {
        ResponseEntity<ErrorResponse> response =
                handler.handleGeneric(new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE), request);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE);
        assertThat(errorCounter.get()).isEqualTo(1);
    }

    @Test
    void failingUserLookupDuringLoginIsAServerErrorNotBadCredentials() {
        ResponseEntity<ErrorResponse> response = handler.handleInternalAuthentication(
                new InternalAuthenticationServiceException("db down"), request);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.INTERNAL_SERVER_ERROR);
        assertThat(errorCounter.get()).isEqualTo(1);
    }

    @Test
    void tooManyRequestsIs429WithRetryAfter() {
        ResponseEntity<ErrorResponse> response = handler.handleTooManyRequests(
                new TooManyRequestsException("Too many failed login attempts. Try again in a few minutes.", 120), request);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS);
        assertThat(response.getHeaders().getFirst(HttpHeaders.RETRY_AFTER)).isEqualTo("120");
        assertThat(response.getBody().getMessage()).isEqualTo("Too many failed login attempts. Try again in a few minutes.");
        assertThat(errorCounter.get()).isZero();
    }
}
