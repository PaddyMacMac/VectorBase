package uk.clairetech.vectorbase.catalogue.exception;

public final class ProductNotFoundException extends RuntimeException {
    public ProductNotFoundException() {
        super("Product not found.");
    }
}
