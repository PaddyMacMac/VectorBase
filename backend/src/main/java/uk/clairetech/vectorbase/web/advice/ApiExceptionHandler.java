package uk.clairetech.vectorbase.web.advice;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import uk.clairetech.vectorbase.ai.exception.AiUnavailableException;
import uk.clairetech.vectorbase.catalogue.exception.ProductConflictException;
import uk.clairetech.vectorbase.catalogue.exception.ProductNotFoundException;
import uk.clairetech.vectorbase.settings.exception.ConfigurationConflictException;
import uk.clairetech.vectorbase.settings.exception.DatabaseCheckException;
import uk.clairetech.vectorbase.settings.exception.ForbiddenRequestException;
import uk.clairetech.vectorbase.settings.exception.KeyStorageException;
import uk.clairetech.vectorbase.shared.validation.InvalidInputException;

@RestControllerAdvice
public class ApiExceptionHandler {

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ProblemDetail malformed() {
        return problem(HttpStatus.BAD_REQUEST, "Check the request fields and try again.");
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail invalidFields(MethodArgumentNotValidException exception) {
        var problem = malformed();
        var fields = exception.getBindingResult().getFieldErrors().stream()
                .map(error -> error.getField())
                .distinct()
                .sorted()
                .toList();
        problem.setProperty("fields", fields);
        return problem;
    }

    @ExceptionHandler(InvalidInputException.class)
    public ProblemDetail invalid(InvalidInputException exception) {
        return problem(HttpStatus.BAD_REQUEST, exception.getMessage());
    }

    @ExceptionHandler(ForbiddenRequestException.class)
    public ProblemDetail forbidden(ForbiddenRequestException exception) {
        return problem(HttpStatus.FORBIDDEN, exception.getMessage());
    }

    @ExceptionHandler(ProductNotFoundException.class)
    public ProblemDetail notFound(ProductNotFoundException exception) {
        return problem(HttpStatus.NOT_FOUND, exception.getMessage());
    }

    @ExceptionHandler(ProductConflictException.class)
    public ProblemDetail duplicate(ProductConflictException exception) {
        return problem(HttpStatus.CONFLICT, exception.getMessage());
    }

    @ExceptionHandler(ConfigurationConflictException.class)
    public ProblemDetail conflict(ConfigurationConflictException exception) {
        return problem(HttpStatus.CONFLICT, exception.getMessage());
    }

    @ExceptionHandler(KeyStorageException.class)
    public ProblemDetail keyStorage(KeyStorageException exception) {
        return problem(HttpStatus.INTERNAL_SERVER_ERROR, exception.getMessage());
    }

    @ExceptionHandler(DatabaseCheckException.class)
    public ProblemDetail databaseCheck(DatabaseCheckException exception) {
        return problem(HttpStatus.SERVICE_UNAVAILABLE, exception.getMessage());
    }

    @ExceptionHandler(AiUnavailableException.class)
    public ProblemDetail unavailable() {
        return problem(
                HttpStatus.SERVICE_UNAVAILABLE,
                "Gemini is unavailable. Check the API key, model, connection and usage limits.");
    }

    private static ProblemDetail problem(HttpStatus status, String detail) {
        return ProblemDetail.forStatusAndDetail(status, detail);
    }
}
