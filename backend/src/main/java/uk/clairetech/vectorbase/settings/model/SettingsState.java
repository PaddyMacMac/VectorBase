package uk.clairetech.vectorbase.settings.model;

import java.util.List;
import lombok.Builder;
import uk.clairetech.vectorbase.ai.model.ModelSelection;
import uk.clairetech.vectorbase.indexing.model.IndexCounts;

@Builder
public record SettingsState(
        ModelSelection selected,
        List<String> chats,
        List<String> embeddings,
        boolean enabled,
        boolean paused,
        IndexCounts counts,
        String keyMode) {
    public SettingsState {
        chats = List.copyOf(chats);
        embeddings = List.copyOf(embeddings);
    }
}
