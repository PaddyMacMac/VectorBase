package uk.clairetech.vectorbase.catalogue.model;

import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Objects;
import lombok.Builder;

@Builder
public record Product(long id, String name, BigDecimal price, String description, float[] embedding, boolean indexed) {
    public Product {
        embedding = embedding == null ? null : embedding.clone();
    }

    @Override
    public float[] embedding() {
        return embedding == null ? null : embedding.clone();
    }

    @Override
    public boolean equals(Object other) {
        return other instanceof Product product
                && id == product.id
                && indexed == product.indexed
                && Objects.equals(name, product.name)
                && Objects.equals(price, product.price)
                && Objects.equals(description, product.description)
                && Arrays.equals(embedding, product.embedding);
    }

    @Override
    public int hashCode() {
        return Objects.hash(id, name, price, description, Arrays.hashCode(embedding), indexed);
    }
}
