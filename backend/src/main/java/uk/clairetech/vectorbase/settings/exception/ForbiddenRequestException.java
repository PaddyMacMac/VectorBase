package uk.clairetech.vectorbase.settings.exception;

/** The request did not come from the local application. */
public final class ForbiddenRequestException extends RuntimeException {
    public ForbiddenRequestException(String message) {
        super(message);
    }
}
