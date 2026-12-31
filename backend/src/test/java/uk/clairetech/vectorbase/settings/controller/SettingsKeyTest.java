package uk.clairetech.vectorbase.settings.controller;

import uk.clairetech.vectorbase.ai.integration.GeminiGateway;
import uk.clairetech.vectorbase.configuration.CatalogueProperties;
import uk.clairetech.vectorbase.settings.exception.ConfigurationConflictException;
import uk.clairetech.vectorbase.settings.exception.ForbiddenRequestException;
import uk.clairetech.vectorbase.settings.infrastructure.WindowsKeyStore;
import uk.clairetech.vectorbase.settings.model.ApiKeySubmission;
import uk.clairetech.vectorbase.settings.service.SettingsService;
import uk.clairetech.vectorbase.shared.validation.InvalidInputException;
import uk.clairetech.vectorbase.web.advice.ApiExceptionHandler;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

class SettingsKeyTest {

    private SettingsController settings = controller("normal");

    private static SettingsController controller(String mode) {
        var properties = CatalogueProperties.builder()
            .key("")
            .chatModel("chat")
            .embeddingModel("embedding")
            .keyMode(mode)
            .build();
        var service = new SettingsService(
            null, null, null, new GeminiGateway(properties), new WindowsKeyStore(), properties);
        return new SettingsController(service, null);
    }

    private HttpStatus status(String key, String host) {
        var error = assertThrows(RuntimeException.class, () ->
            settings.submitKey(new ApiKeySubmission(key, true), host, null)
        );
        var advice = new ApiExceptionHandler();
        var problem = switch (error) {
            case InvalidInputException invalid -> advice.invalid(invalid);
            case ForbiddenRequestException forbidden -> advice.forbidden(forbidden);
            case ConfigurationConflictException conflict -> advice.conflict(conflict);
            default -> throw error;
        };
        return HttpStatus.valueOf(problem.getStatus());
    }

    @Test
    void rejectsMalformedKeys() {
        assertEquals(HttpStatus.BAD_REQUEST, status("short", "127.0.0.1:5173"));
        assertEquals(HttpStatus.BAD_REQUEST, status(null, "localhost"));
    }

    @Test
    void rejectsForeignHosts() {
        assertEquals(HttpStatus.FORBIDDEN, status("x".repeat(30), "example.com"));
    }

    @Test
    void hidesKeysAndRejectsOtherOrigins() {
        String fake = "x".repeat(30);
        var value = new ApiKeySubmission(fake, true);
        assertEquals("ApiKeySubmission[redacted]", value.toString());
        assertThrows(ForbiddenRequestException.class, () ->
            settings.submitKey(value, "localhost:5173", "https://unrelated.example")
        );
    }

    @Test
    void launchOptionsPreventUnexpectedKeyReplacement() {
        for (var mode : java.util.List.of("disabled", "environment")) {
            settings = controller(mode);
            assertEquals(HttpStatus.CONFLICT, status("x".repeat(30), "localhost:5173"));
        }
    }
}
