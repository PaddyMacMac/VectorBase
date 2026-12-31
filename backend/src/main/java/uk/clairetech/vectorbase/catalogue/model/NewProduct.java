package uk.clairetech.vectorbase.catalogue.model;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.Arrays;
import java.util.Objects;
import lombok.Builder;
import uk.clairetech.vectorbase.shared.validation.InputValidation;

@Builder(toBuilder = true)
public record NewProduct(
        @NotBlank @Size(max = InputValidation.NAME_LENGTH) String name,
        @NotNull @DecimalMin("0") @DecimalMax("99999999.99") BigDecimal price,
        @Size(max = InputValidation.DESCRIPTION_LENGTH) String description,
        float[] embedding) {
    public NewProduct {
        embedding = embedding == null ? null : embedding.clone();
    }

    @Override
    public float[] embedding() {
        return embedding == null ? null : embedding.clone();
    }

    @Override
    public boolean equals(Object other) {
        return other instanceof NewProduct product
                && Objects.equals(name, product.name)
                && Objects.equals(price, product.price)
                && Objects.equals(description, product.description)
                && Arrays.equals(embedding, product.embedding);
    }

    @Override
    public int hashCode() {
        return Objects.hash(name, price, description, Arrays.hashCode(embedding));
    }
}
