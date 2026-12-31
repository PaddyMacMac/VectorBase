package uk.clairetech.vectorbase.ai.integration;

import com.google.genai.Client;
import jakarta.annotation.PreDestroy;
import java.util.List;
import java.util.concurrent.locks.Lock;
import java.util.concurrent.locks.ReentrantReadWriteLock;
import java.util.function.Supplier;
import lombok.extern.slf4j.Slf4j;
import org.springframework.ai.chat.messages.SystemMessage;
import org.springframework.ai.chat.messages.UserMessage;
import org.springframework.ai.chat.prompt.Prompt;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import uk.clairetech.vectorbase.ai.exception.AiUnavailableException;
import uk.clairetech.vectorbase.ai.model.ModelCatalogue;
import uk.clairetech.vectorbase.ai.model.ModelProbe;
import uk.clairetech.vectorbase.ai.model.ModelSelection;
import uk.clairetech.vectorbase.configuration.CatalogueProperties;
import uk.clairetech.vectorbase.shared.validation.InputValidation;

/**
 * Owns the Gemini client. Calls share a read lock; replacing the client or models takes the write lock,
 * so a replaced client stays open until its last in-flight call finishes.
 */
@Slf4j
@Service
public class GeminiGateway {
    private final ReentrantReadWriteLock lifecycle = new ReentrantReadWriteLock(true);
    private volatile Client client;
    private volatile GeminiModels active;

    @Autowired
    public GeminiGateway(CatalogueProperties properties) {
        this(
                properties.key().isBlank() ? null : GeminiClientFactory.connect(properties.key()),
                new ModelSelection(properties.chatModel(), properties.embeddingModel()));
    }

    public GeminiGateway(Client client, ModelSelection selection) {
        this.client = client;
        select(selection);
    }

    public boolean enabled() {
        return client != null;
    }

    public ModelSelection selection() {
        return active.selection();
    }

    public void select(ModelSelection selection) {
        locked(lifecycle.writeLock(), () -> active = GeminiModels.create(client, selection));
    }

    public void useKey(String key) {
        locked(lifecycle.writeLock(), () -> {
            replaceClient(GeminiClientFactory.connect(key));
            return null;
        });
    }

    public ModelCatalogue availableModels() {
        return locked(lifecycle.readLock(), () -> {
            requireClient();
            return GeminiModelDiscovery.discover(client);
        });
    }

    public ModelCatalogue modelsForKey(String key) {
        try (var candidate = GeminiClientFactory.connect(key)) {
            return GeminiModelDiscovery.discover(candidate);
        }
    }

    public ModelProbe probe(ModelSelection selection) {
        return locked(lifecycle.readLock(), () -> {
            requireClient();
            var models = GeminiModels.create(client, selection);
            var embeddingOk = succeeds(() -> requestEmbedding(models, "Vectorbase connection test"));
            var chatOk = succeeds(() -> requestProbeReply(models));
            return new ModelProbe(chatOk, embeddingOk);
        });
    }

    public float[] embed(String input) {
        return locked(lifecycle.readLock(), () -> requestEmbedding(active, input));
    }

    public String answer(String context) {
        return locked(lifecycle.readLock(), () -> {
            requireClient();
            return requestReply(context);
        });
    }

    @PreDestroy
    public void close() {
        locked(lifecycle.writeLock(), () -> {
            if (client != null) {
                client.close();
                client = null;
            }
            return null;
        });
    }

    private void replaceClient(Client next) {
        var previous = client;
        try {
            active = GeminiModels.create(next, active.selection());
            client = next;
        } catch (RuntimeException failure) {
            next.close();
            throw failure;
        }
        if (previous != null) previous.close();
    }

    private void requireClient() {
        if (!enabled()) throw new AiUnavailableException();
    }

    private float[] requestEmbedding(GeminiModels models, String input) {
        requireClient();
        try {
            var embedding = models.embeddings().embed(input);
            InputValidation.validateVector(embedding, InputValidation.AI_DIMENSIONS);
            return embedding;
        } catch (RuntimeException failure) {
            throw unavailable("embedding", failure);
        }
    }

    private String requestReply(String context) {
        try {
            var prompt = new Prompt(List.of(
                    new SystemMessage(AssistantPrompt.INSTRUCTIONS), new UserMessage(context)));
            var reply = active.chat().call(prompt).getResult().getOutput().getText();
            if (reply == null || reply.isBlank()) throw new AiUnavailableException();
            return reply;
        } catch (RuntimeException failure) {
            throw unavailable("chat", failure);
        }
    }

    private boolean requestProbeReply(GeminiModels models) {
        try {
            var reply = models.chat().call("Reply with the single word OK.");
            return reply != null && !reply.isBlank();
        } catch (RuntimeException failure) {
            throw unavailable("chat probe", failure);
        }
    }

    // Log only the exception type: messages can include request metadata.
    private static AiUnavailableException unavailable(String operation, RuntimeException failure) {
        log.warn("Gemini {} request failed: {}", operation, failure.getClass().getSimpleName());
        return new AiUnavailableException();
    }

    private static boolean succeeds(Supplier<?> request) {
        try {
            return !Boolean.FALSE.equals(request.get());
        } catch (AiUnavailableException failure) {
            return false;
        }
    }

    private static <T> T locked(Lock lock, Supplier<T> action) {
        lock.lock();
        try {
            return action.get();
        } finally {
            lock.unlock();
        }
    }
}
