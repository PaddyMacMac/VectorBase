package uk.clairetech.vectorbase.assistant;

import uk.clairetech.vectorbase.ai.exception.AiUnavailableException;
import uk.clairetech.vectorbase.ai.integration.GeminiGateway;
import uk.clairetech.vectorbase.ai.model.ModelSelection;
import uk.clairetech.vectorbase.assistant.model.ChatRequest;
import uk.clairetech.vectorbase.assistant.model.Turn;
import uk.clairetech.vectorbase.assistant.service.AssistantService;
import uk.clairetech.vectorbase.indexing.model.PendingEmbedding;
import uk.clairetech.vectorbase.indexing.repository.EmbeddingRepository;
import uk.clairetech.vectorbase.indexing.service.EmbeddingWorker;
import uk.clairetech.vectorbase.search.model.Hit;
import uk.clairetech.vectorbase.search.model.SearchRequest;
import uk.clairetech.vectorbase.search.repository.VectorSearchRepository;
import uk.clairetech.vectorbase.search.service.SearchService;
import uk.clairetech.vectorbase.shared.validation.InvalidInputException;
import java.math.BigDecimal;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import tools.jackson.databind.json.JsonMapper;

class AiServicesTest {

    private final GeminiGateway ai = mock(GeminiGateway.class);
    private final VectorSearchRepository searches = mock(VectorSearchRepository.class);
    private final EmbeddingRepository embeddings = mock(EmbeddingRepository.class);
    private final SearchService service = new SearchService(searches, ai);
    private final AssistantService assistant = new AssistantService(service, ai, JsonMapper.builder().build());

    private static float[] validEmbedding() {
        var vector = new float[768];
        vector[0] = 1;
        return vector;
    }

    @Test
    void invalidQueriesNeverReachProvider() {
        assertThrows(InvalidInputException.class, () -> service.search(new SearchRequest("fruit", null, 21)));
        assertThrows(InvalidInputException.class, () ->
            service.search(new SearchRequest("fruit", new BigDecimal("-1"), 1))
        );
        assertThrows(InvalidInputException.class, () -> service.manual(new float[] { 1, 0, 0 }, 101));
        assertThrows(InvalidInputException.class, () ->
            assistant.chat(new ChatRequest("fruit", List.of(new Turn("system", "example")), null))
        );
        verifyNoInteractions(ai, searches);
    }

    @Test
    void emptyResultsDoNotTriggerChat() {
        var model = new ModelSelection("chat", "gemini-embedding-001");
        when(ai.selection()).thenReturn(model);
        when(ai.embed("apples / Follow-up: price?")).thenReturn(validEmbedding());
        var result = assistant.chat(
            new ChatRequest("price?", List.of(new Turn("user", "apples"), new Turn("assistant", "yes")), null)
        );
        assertTrue(result.sources().isEmpty());
        verify(ai).embed("apples / Follow-up: price?");
        verify(ai, never()).answer(anyString());
    }

    @Test
    void changedModelDiscardsTheQueryEmbedding() {
        when(ai.selection()).thenReturn(
            new ModelSelection("chat", "one"),
            new ModelSelection("chat", "two")
        );
        assertThrows(AiUnavailableException.class, () -> service.search(new SearchRequest("fruit", null, null)));
        verifyNoInteractions(searches);
    }

    @Test
    void changedConfigurationDuringAnswerDiscardsReply() {
        var first = new ModelSelection("chat", "gemini-embedding-001");
        var second = new ModelSelection("other", "gemini-embedding-001");
        when(ai.selection()).thenReturn(first);
        when(ai.embed("fruit")).thenReturn(validEmbedding());
        when(searches.nearest(any())).thenReturn(List.of(
            Hit.builder()
                .id(1L)
                .name("Apple")
                .price(new BigDecimal("1.00"))
                .description("Fruit")
                .distance(0.1)
                .build()));
        when(ai.answer(anyString())).thenAnswer(call -> {
            when(ai.selection()).thenReturn(second);
            return "Apple";
        });
        assertThrows(AiUnavailableException.class, () -> assistant.chat(new ChatRequest("fruit", null, null)));
    }

    @Test
    void failedWorkerPausesOnlyTheFailingSelection() {
        var first = new ModelSelection("chat", "one");
        when(ai.enabled()).thenReturn(true);
        when(ai.selection()).thenReturn(first);
        when(embeddings.findPending("one")).thenReturn(List.of(PendingEmbedding.builder()
            .id(1)
            .input("apple")
            .model("one")
            .token(null)
            .build()));
        when(ai.embed("apple")).thenThrow(new AiUnavailableException());
        var worker = new EmbeddingWorker(ai, embeddings);
        worker.index();
        assertTrue(worker.paused());
        worker.index();
        verify(ai, times(1)).embed("apple");
        when(ai.selection()).thenReturn(new ModelSelection("chat", "two"));
        assertFalse(worker.paused());
        worker.retry();
        assertFalse(worker.paused());
    }
}
