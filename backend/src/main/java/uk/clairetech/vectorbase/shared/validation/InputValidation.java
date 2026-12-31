package uk.clairetech.vectorbase.shared.validation;

import java.math.BigDecimal;

/** Domain validation rules for values supplied by clients. */
public final class InputValidation {
    public static final int MANUAL_DIMENSIONS = 3;
    public static final int AI_DIMENSIONS = 768;
    public static final int NAME_LENGTH = 100;
    public static final int DESCRIPTION_LENGTH = 800;
    private static final BigDecimal MAXIMUM_PRICE = new BigDecimal("99999999.99");

    private InputValidation() {}

    public static void validateVector(float[] vector, int dimensions) {
        if (vector == null || vector.length != dimensions) {
            throw new InvalidInputException("Wrong vector size.");
        }
        var hasNonZeroCoordinate = false;
        for (var coordinate : vector) {
            if (!Float.isFinite(coordinate)) throw new InvalidInputException("Use finite coordinates.");
            hasNonZeroCoordinate |= coordinate != 0;
        }
        if (!hasNonZeroCoordinate) throw new InvalidInputException("Use at least one nonzero value.");
    }

    public static BigDecimal price(BigDecimal value) {
        if (value == null
                || value.signum() < 0
                || value.stripTrailingZeros().scale() > 2
                || value.compareTo(MAXIMUM_PRICE) > 0) {
            throw new InvalidInputException("Enter a positive price or zero with up to two decimals.");
        }
        return value;
    }

    public static String text(String value, int maximumLength) {
        if (value == null || value.isBlank() || value.length() > maximumLength || value.indexOf(0) >= 0) {
            throw new InvalidInputException("Enter between 1 and " + maximumLength + " characters.");
        }
        return value.strip();
    }

    public static String description(String value) {
        if (value == null) return "";
        if (value.indexOf(0) >= 0) throw new InvalidInputException("Description contains an invalid character.");
        if (value.length() <= DESCRIPTION_LENGTH && value.isBlank()) return "";
        return text(value, DESCRIPTION_LENGTH);
    }
}
