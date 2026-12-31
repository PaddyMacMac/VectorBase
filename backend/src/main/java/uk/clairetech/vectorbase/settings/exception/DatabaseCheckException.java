package uk.clairetech.vectorbase.settings.exception;

/** The database or pgvector check failed. */
public final class DatabaseCheckException extends RuntimeException {
    public DatabaseCheckException(String message) {
        super(message);
    }
}
