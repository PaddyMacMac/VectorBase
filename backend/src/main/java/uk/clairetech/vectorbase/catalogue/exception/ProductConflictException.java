package uk.clairetech.vectorbase.catalogue.exception;

public final class ProductConflictException extends RuntimeException {
    public ProductConflictException(Throwable cause) {
        super("A product with that name already exists.", cause);
    }
}
