package uk.clairetech.vectorbase.web.advice;

import uk.clairetech.vectorbase.catalogue.exception.ProductConflictException;
import uk.clairetech.vectorbase.shared.validation.InvalidInputException;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.assertEquals;

class ApiExceptionHandlerTest {
    private final ApiExceptionHandler advice = new ApiExceptionHandler();

    @Test
    void mapsExplicitInputErrors() {
        var problem = advice.invalid(new InvalidInputException("Invalid vector"));
        assertEquals(400, problem.getStatus());
        assertEquals("Invalid vector", problem.getDetail());
    }

    @Test
    void mapsProductConflicts() {
        assertEquals(409, advice.duplicate(new ProductConflictException(null)).getStatus());
    }

    @Test
    void reportsProviderFailureWithoutProviderDependency() {
        assertEquals(503, advice.unavailable().getStatus());
    }
}
