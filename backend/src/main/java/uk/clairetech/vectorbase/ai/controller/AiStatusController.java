package uk.clairetech.vectorbase.ai.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import uk.clairetech.vectorbase.ai.integration.GeminiGateway;
import uk.clairetech.vectorbase.ai.model.AiStatus;
import uk.clairetech.vectorbase.indexing.service.EmbeddingWorker;
import uk.clairetech.vectorbase.shared.validation.InputValidation;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AiStatusController {
    private final EmbeddingWorker worker;
    private final GeminiGateway gemini;

    @GetMapping("/status")
    public AiStatus status() {
        var selection = gemini.selection();
        return AiStatus.builder()
                .enabled(gemini.enabled())
                .paused(worker.paused())
                .chatModel(selection.chatModel())
                .embeddingModel(selection.embeddingModel())
                .dimensions(InputValidation.AI_DIMENSIONS)
                .build();
    }

    @PostMapping(value = "/retry", consumes = "application/json")
    public AiStatus retry() {
        worker.retry();
        return status();
    }
}
