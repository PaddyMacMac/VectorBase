package uk.clairetech.vectorbase.ai.integration;

import com.google.genai.Client;
import com.google.genai.types.ListModelsConfig;
import java.util.List;
import java.util.TreeSet;
import uk.clairetech.vectorbase.ai.model.ModelCatalogue;

final class GeminiModelDiscovery {
    private GeminiModelDiscovery() {}

    static ModelCatalogue discover(Client client) {
        var chats = new TreeSet<String>();
        var embeddings = new TreeSet<String>();
        for (var model : client.models.list(ListModelsConfig.builder().build())) {
            var name = model.name().orElse("").replaceFirst("^models/", "");
            if (!name.matches("gemini-[A-Za-z0-9_.-]+")) continue;
            var actions = model.supportedActions().orElse(List.of());
            if (actions.contains("embedContent")) {
                embeddings.add(name);
            } else if (actions.contains("generateContent") && !name.matches(".*(image|tts|audio|live).*")) {
                chats.add(name);
            }
        }
        return new ModelCatalogue(List.copyOf(chats), List.copyOf(embeddings));
    }
}
