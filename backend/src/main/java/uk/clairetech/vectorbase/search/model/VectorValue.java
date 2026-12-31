package uk.clairetech.vectorbase.search.model;

import java.util.Arrays;
import uk.clairetech.vectorbase.shared.validation.InputValidation;

/** An immutable, validated vector with value equality. */
public final class VectorValue {
    private final float[] coordinates;

    public VectorValue(float[] coordinates, int dimensions) {
        this.coordinates = coordinates == null ? null : coordinates.clone();
        InputValidation.validateVector(this.coordinates, dimensions);
    }

    public int dimensions() {
        return coordinates.length;
    }

    public float[] toArray() {
        return coordinates.clone();
    }

    @Override
    public boolean equals(Object other) {
        return other instanceof VectorValue vector && Arrays.equals(coordinates, vector.coordinates);
    }

    @Override
    public int hashCode() {
        return Arrays.hashCode(coordinates);
    }
}
