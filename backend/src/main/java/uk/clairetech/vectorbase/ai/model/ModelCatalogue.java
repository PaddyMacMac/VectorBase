package uk.clairetech.vectorbase.ai.model;

import java.util.List;

public record ModelCatalogue(List<String> chats, List<String> embeddings) {
    public ModelCatalogue {
        chats = List.copyOf(chats);
        embeddings = List.copyOf(embeddings);
    }
}
