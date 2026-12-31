package uk.clairetech.vectorbase.shared.validation;

public final class InvalidInputException extends IllegalArgumentException {
    public InvalidInputException(String message) {
        super(message);
    }
}
