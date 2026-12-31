package uk.clairetech.vectorbase.settings.exception;

/** The request is not allowed in the current configuration. */
public final class ConfigurationConflictException extends RuntimeException {
    public ConfigurationConflictException(String message) {
        super(message);
    }
}
