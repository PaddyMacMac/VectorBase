package uk.clairetech.vectorbase.settings.exception;

/** The key could not be stored securely. */
public final class KeyStorageException extends RuntimeException {
    public KeyStorageException(String message) {
        super(message);
    }
}
