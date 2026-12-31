package uk.clairetech.vectorbase.assistant.service;

import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tools.jackson.databind.json.JsonMapper;
import uk.clairetech.vectorbase.ai.exception.AiUnavailableException;
import uk.clairetech.vectorbase.ai.integration.GeminiGateway;
import uk.clairetech.vectorbase.ai.model.ModelSelection;
import uk.clairetech.vectorbase.assistant.model.Answer;
import uk.clairetech.vectorbase.assistant.model.ChatRequest;
import uk.clairetech.vectorbase.assistant.model.Turn;
import uk.clairetech.vectorbase.search.model.SearchRequest;
import uk.clairetech.vectorbase.search.service.SearchService;
import uk.clairetech.vectorbase.shared.validation.InputValidation;
import uk.clairetech.vectorbase.shared.validation.InvalidInputException;

@Service
@RequiredArgsConstructor
public class AssistantService {
    private static final int MAXIMUM_HISTORY = 6;
    private static final int MAXIMUM_CONTEXT_FROM_PREVIOUS = 500;
    private static final int SOURCE_LIMIT = 8;

    private final SearchService searches;
    private final GeminiGateway gemini;
    private final JsonMapper json;

    public Answer chat(ChatRequest request) {
        var question = InputValidation.text(request.text(), 600);
        var history = validated(request.history());
        var query = followUp(previousQuestion(history), question);

        var selection = gemini.selection();
        var hits = searches.search(new SearchRequest(query, request.budget(), SOURCE_LIMIT));
        requireUnchanged(selection);
        if (hits.isEmpty()) {
            return new Answer("No indexed products match these filters. Check the index or adjust your budget.", hits);
        }

        var context = json.writeValueAsString(Map.of("history", history, "question", question, "catalogue", hits));
        var reply = gemini.answer(context);
        requireUnchanged(selection);
        return new Answer(reply, hits);
    }

    private void requireUnchanged(ModelSelection selection) {
        if (selection != gemini.selection()) throw new AiUnavailableException();
    }

    private static List<Turn> validated(List<Turn> history) {
        if (history == null) return List.of();
        if (history.size() > MAXIMUM_HISTORY) throw new InvalidInputException("Use up to six prior messages.");
        history.forEach(AssistantService::validate);
        return history;
    }

    private static void validate(Turn turn) {
        if (turn == null || !("user".equals(turn.role()) || "assistant".equals(turn.role()))) {
            throw new InvalidInputException("Invalid conversation.");
        }
        InputValidation.text(turn.text(), 2000);
    }

    private static String previousQuestion(List<Turn> history) {
        return history.reversed().stream()
                .filter(turn -> "user".equals(turn.role()))
                .map(turn -> turn.text().strip())
                .findFirst()
                .orElse("");
    }

    // Keep the model input within the search limit without splitting a UTF-16 pair.
    private static String followUp(String previous, String question) {
        if (previous.isEmpty()) return question;
        var end = Math.min(previous.length(), MAXIMUM_CONTEXT_FROM_PREVIOUS);
        if (Character.isHighSurrogate(previous.charAt(end - 1))) end--;
        return previous.substring(0, end) + " / Follow-up: " + question;
    }
}
