package uk.clairetech.vectorbase.settings.service;

import jakarta.annotation.PostConstruct;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.stream.Stream;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.sql.init.dependency.DependsOnDatabaseInitialization;
import org.springframework.stereotype.Service;
import uk.clairetech.vectorbase.ai.integration.GeminiGateway;
import uk.clairetech.vectorbase.ai.model.ModelCatalogue;
import uk.clairetech.vectorbase.ai.model.ModelProbe;
import uk.clairetech.vectorbase.ai.model.ModelSelection;
import uk.clairetech.vectorbase.configuration.CatalogueProperties;
import uk.clairetech.vectorbase.indexing.repository.EmbeddingRepository;
import uk.clairetech.vectorbase.indexing.service.EmbeddingWorker;
import uk.clairetech.vectorbase.settings.exception.ConfigurationConflictException;
import uk.clairetech.vectorbase.settings.infrastructure.WindowsKeyStore;
import uk.clairetech.vectorbase.settings.model.ModelUpdate;
import uk.clairetech.vectorbase.settings.model.RefreshRequest;
import uk.clairetech.vectorbase.settings.model.SettingsState;
import uk.clairetech.vectorbase.settings.repository.SettingsRepository;
import uk.clairetech.vectorbase.shared.validation.InvalidInputException;

/** Coordinates key and model changes. Public operations are synchronised so that they cannot interleave. */
@Slf4j
@Service
@DependsOnDatabaseInitialization
public class SettingsService {
    private static final List<String> DEFAULT_CHAT_MODELS =
            List.of("gemini-3.5-flash-lite", "gemini-3.6-flash", "gemini-3.1-flash-lite");
    private static final List<String> DEFAULT_EMBEDDING_MODELS =
            List.of("gemini-embedding-2", "gemini-embedding-001");

    private final SettingsRepository repository;
    private final EmbeddingRepository embeddings;
    private final EmbeddingWorker worker;
    private final GeminiGateway gemini;
    private final WindowsKeyStore keyStore;
    private final String keyMode;
    private ModelCatalogue options;

    public SettingsService(
            SettingsRepository repository,
            EmbeddingRepository embeddings,
            EmbeddingWorker worker,
            GeminiGateway gemini,
            WindowsKeyStore keyStore,
            CatalogueProperties properties) {
        this.repository = repository;
        this.embeddings = embeddings;
        this.worker = worker;
        this.gemini = gemini;
        this.keyStore = keyStore;
        this.keyMode = properties.keyMode();
        options = withSelected(new ModelCatalogue(DEFAULT_CHAT_MODELS, DEFAULT_EMBEDDING_MODELS));
    }

    @PostConstruct
    public void restore() {
        repository.findSelection()
                .filter(SettingsService::hasValidNames)
                .ifPresent(gemini::select);
        options = withSelected(options);
        if (!gemini.enabled()) return;
        try {
            options = withSelected(gemini.availableModels());
        } catch (RuntimeException failure) {
            // Keep the saved pair when discovery is offline: a fallback model could silently
            // invalidate the existing index.
            log.warn("Model discovery failed: {}", failure.getClass().getSimpleName());
        }
    }

    public synchronized SettingsState state() {
        var selection = gemini.selection();
        return SettingsState.builder()
                .selected(selection)
                .chats(options.chats())
                .embeddings(options.embeddings())
                .enabled(gemini.enabled())
                .paused(worker.paused())
                .counts(embeddings.counts(selection.embeddingModel()))
                .keyMode(keyMode)
                .build();
    }

    public synchronized ModelCatalogue submitKey(String candidate, boolean save) {
        if (!"normal".equals(keyMode)) {
            throw new ConfigurationConflictException("Key changes are disabled by launch options.");
        }
        var key = candidate == null ? "" : candidate.strip();
        if (!key.matches("[A-Za-z0-9_.\\-]{20,200}")) {
            throw new InvalidInputException("That does not look like an API key.");
        }
        var found = discoverWith(key);
        if (save) {
            keyStore.save(key);
            gemini.useKey(key);
            options = withSelected(found);
            worker.retry();
        }
        return found;
    }

    public synchronized ModelProbe test(ModelSelection selection) {
        requireKey();
        requireSupported(selection);
        return gemini.probe(selection);
    }

    public synchronized SettingsState update(ModelUpdate update) {
        requireKey();
        var chosen = update.selection();
        requireSupported(chosen);
        var current = gemini.selection().embeddingModel();
        var changesEmbeddings = !chosen.embeddingModel().equals(current);
        if (changesEmbeddings && (!update.confirmReindex() || refreshInProgress(current))) {
            throw new ConfigurationConflictException("Confirm reindexing and wait for any refresh to finish.");
        }
        repository.saveSelection(chosen);
        gemini.select(chosen);
        if (changesEmbeddings) worker.retry();
        return state();
    }

    public synchronized SettingsState regenerate(RefreshRequest request) {
        requireKey();
        var current = gemini.selection().embeddingModel();
        if (!request.confirm() || !current.equals(request.embeddingModel()) || refreshInProgress(current)) {
            throw new ConfigurationConflictException("Check the selected model and refresh status.");
        }
        embeddings.requestRefresh();
        worker.retry();
        return state();
    }

    private ModelCatalogue discoverWith(String key) {
        try {
            return gemini.modelsForKey(key);
        } catch (RuntimeException failure) {
            log.warn("Key check failed: {}", failure.getClass().getSimpleName());
            throw new InvalidInputException("Google did not accept the key, or could not be reached.");
        }
    }

    private void requireKey() {
        if (!gemini.enabled()) throw new ConfigurationConflictException("Configure Gemini first.");
    }

    private void requireSupported(ModelSelection selection) {
        if (selection == null
                || selection.chatModel() == null
                || selection.embeddingModel() == null
                || !options.chats().contains(selection.chatModel())
                || !options.embeddings().contains(selection.embeddingModel())) {
            throw new InvalidInputException("Unknown model.");
        }
    }

    private boolean refreshInProgress(String embeddingModel) {
        return embeddings.counts(embeddingModel).forced() > 0;
    }

    // The selected pair always stays on the menu, listed first.
    private ModelCatalogue withSelected(ModelCatalogue found) {
        var selection = gemini.selection();
        return new ModelCatalogue(
                first(selection.chatModel(), found.chats()),
                first(selection.embeddingModel(), found.embeddings()));
    }

    private static List<String> first(String current, List<String> others) {
        var all = new LinkedHashSet<String>();
        Stream.concat(Stream.of(current), others.stream()).forEach(all::add);
        return List.copyOf(all);
    }

    private static boolean hasValidNames(ModelSelection selection) {
        return isValidName(selection.chatModel()) && isValidName(selection.embeddingModel());
    }

    private static boolean isValidName(String model) {
        return model != null && model.matches("[A-Za-z0-9_.-]{1,128}");
    }
}
