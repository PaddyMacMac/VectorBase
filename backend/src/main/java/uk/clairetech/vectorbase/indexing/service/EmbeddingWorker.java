package uk.clairetech.vectorbase.indexing.service;

import java.util.concurrent.atomic.AtomicReference;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import uk.clairetech.vectorbase.ai.exception.AiUnavailableException;
import uk.clairetech.vectorbase.ai.integration.GeminiGateway;
import uk.clairetech.vectorbase.ai.model.ModelSelection;
import uk.clairetech.vectorbase.indexing.repository.EmbeddingRepository;

@Component
@RequiredArgsConstructor
public class EmbeddingWorker {
    private final GeminiGateway gemini;
    private final EmbeddingRepository embeddings;
    // A failure from a superseded configuration must not pause the new one.
    private final AtomicReference<ModelSelection> failed = new AtomicReference<>();

    @Scheduled(initialDelayString = "${catalogue.initial-delay:1500}", fixedDelay = 4000)
    public void index() {
        if (!gemini.enabled() || paused()) return;
        var selection = gemini.selection();
        try {
            indexPending(selection);
        } catch (AiUnavailableException failure) {
            failed.set(selection); // Avoid repeatedly spending quota on a failed configuration.
        }
    }

    public boolean paused() {
        return failed.get() == gemini.selection();
    }

    public void retry() {
        failed.set(null);
    }

    private void indexPending(ModelSelection selection) {
        for (var pending : embeddings.findPending(selection.embeddingModel())) {
            if (selection != gemini.selection() || !pending.model().equals(selection.embeddingModel())) return;
            var embedding = gemini.embed(pending.input());
            if (selection != gemini.selection()) return;
            embeddings.saveEmbedding(pending, embedding);
        }
    }
}
