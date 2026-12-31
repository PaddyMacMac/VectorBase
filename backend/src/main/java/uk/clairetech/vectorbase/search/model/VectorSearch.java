package uk.clairetech.vectorbase.search.model;

import java.math.BigDecimal;
import java.util.Objects;
import lombok.Builder;
import uk.clairetech.vectorbase.shared.validation.InputValidation;

public sealed interface VectorSearch {
    VectorValue value();

    int limit();

    record Manual(VectorValue value, int limit, Long excludedId) implements VectorSearch {
        public Manual {
            requireDimensions(value, InputValidation.MANUAL_DIMENSIONS);
        }

        public Manual(float[] coordinates, int limit, Long excludedId) {
            this(new VectorValue(coordinates, InputValidation.MANUAL_DIMENSIONS), limit, excludedId);
        }
    }

    @Builder
    record Semantic(VectorValue value, int limit, String model, BigDecimal budget) implements VectorSearch {
        public Semantic {
            requireDimensions(value, InputValidation.AI_DIMENSIONS);
        }
    }

    private static void requireDimensions(VectorValue value, int dimensions) {
        Objects.requireNonNull(value, "value");
        InputValidation.validateVector(value.toArray(), dimensions);
    }
}
