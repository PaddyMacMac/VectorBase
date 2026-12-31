package uk.clairetech.vectorbase.assistant.model;

import java.util.List;
import uk.clairetech.vectorbase.search.model.Hit;

public record Answer(String reply, List<Hit> sources) {
    public Answer {
        sources = List.copyOf(sources);
    }
}
