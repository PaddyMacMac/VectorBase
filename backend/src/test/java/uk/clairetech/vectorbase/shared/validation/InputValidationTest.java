package uk.clairetech.vectorbase.shared.validation;

import uk.clairetech.vectorbase.ai.exception.AiUnavailableException;
import uk.clairetech.vectorbase.ai.integration.GeminiGateway;
import uk.clairetech.vectorbase.configuration.CatalogueProperties;
import java.math.BigDecimal;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class InputValidationTest {

    @Test
    void validatesCoordinates() {
        InputValidation.validateVector(new float[] { 0, 1, -2 }, 3);
        for (float[] v : new float[][] {
            { 1, 2 },
            { 0, 0, 0 },
            { 1, 2, Float.NaN },
        }) {
            assertThrows(InvalidInputException.class, () -> InputValidation.validateVector(v, 3));
        }
    }

    @Test
    void validatesMoney() {
        for (String x : new String[] { "-1", "0.001", "100000000.00" })
            assertThrows(InvalidInputException.class, () -> InputValidation.price(new BigDecimal(x)));
    }

    @Test
    void acceptsBoundaryPricesAndTrailingZeroes() {
        for (String text : new String[] { "0", "0.00", "1.2300", "99999999.99" }) {
            var price = new BigDecimal(text);
            assertEquals(price, InputValidation.price(price));
        }
    }

    @Test
    void validatesOptionalDescriptions() {
        assertEquals("", InputValidation.description(null));
        assertEquals("", InputValidation.description("  "));
        assertEquals("sample", InputValidation.description("  sample "));
        assertEquals(800, InputValidation.description("a".repeat(800)).length());
        assertThrows(InvalidInputException.class, () -> InputValidation.description("a".repeat(801)));
        assertThrows(InvalidInputException.class, () -> InputValidation.description(" ".repeat(801)));
        assertThrows(InvalidInputException.class, () -> InputValidation.description("bad\0text"));
    }

    @Test
    void rejectsMissingAndInfiniteValues() {
        assertThrows(InvalidInputException.class, () -> InputValidation.validateVector(null, 3));
        assertThrows(InvalidInputException.class, () ->
            InputValidation.validateVector(new float[] { 1, 2, Float.POSITIVE_INFINITY }, 3)
        );
        assertThrows(InvalidInputException.class, () -> InputValidation.price(null));
    }

    @Test
    void missingKeyMakesNoNetworkCall() {
        var gemini = new GeminiGateway(CatalogueProperties.builder().key("").chatModel("chat").embeddingModel("embed").keyMode("normal").build());
        assertFalse(gemini.enabled());
        assertThrows(AiUnavailableException.class, () -> gemini.embed("abc"));
    }

    @Test
    void rejectsWhitespace() {
        assertThrows(InvalidInputException.class, () -> InputValidation.text(" ", 100));
    }
}
