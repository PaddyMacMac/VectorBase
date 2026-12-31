package uk.clairetech.vectorbase.search.service;

import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import uk.clairetech.vectorbase.ai.exception.AiUnavailableException;
import uk.clairetech.vectorbase.ai.integration.GeminiGateway;
import uk.clairetech.vectorbase.catalogue.model.Product;
import uk.clairetech.vectorbase.search.model.Hit;
import uk.clairetech.vectorbase.search.model.SearchRequest;
import uk.clairetech.vectorbase.search.model.VectorSearch;
import uk.clairetech.vectorbase.search.model.VectorValue;
import uk.clairetech.vectorbase.search.repository.VectorSearchRepository;
import uk.clairetech.vectorbase.shared.validation.InputValidation;
import uk.clairetech.vectorbase.shared.validation.InvalidInputException;

@Service
@RequiredArgsConstructor
public class SearchService {
    private static final int DEFAULT_SEMANTIC_LIMIT = 6;
    private static final int SIMILAR_LIMIT = 5;

    private final VectorSearchRepository searches;
    private final GeminiGateway gemini;

    public List<Hit> manual(float[] coordinates, int limit) {
        InputValidation.validateVector(coordinates, InputValidation.MANUAL_DIMENSIONS);
        if (limit < 1 || limit > 100) throw new InvalidInputException("Choose 1 to 100 results.");
        return searches.nearest(new VectorSearch.Manual(coordinates, limit, null));
    }

    public List<Hit> similar(Product product) {
        if (product.indexed()) {
            return searches.similar(product.id(), gemini.selection().embeddingModel());
        }
        var embedding = product.embedding();
        if (embedding == null) throw new InvalidInputException("Wait for indexing or add a manual vector.");
        return searches.nearest(new VectorSearch.Manual(embedding, SIMILAR_LIMIT, product.id()));
    }

    public List<Hit> search(SearchRequest request) {
        var limit = request.limit() == null ? DEFAULT_SEMANTIC_LIMIT : request.limit();
        if (limit < 1 || limit > 20) throw new InvalidInputException("Choose 1 to 20 matches.");
        if (request.budget() != null) InputValidation.price(request.budget());
        var query = InputValidation.text(request.text(), 1200);

        var selection = gemini.selection();
        var embedding = gemini.embed(embeddingInput(query, selection.embeddingModel()));
        if (selection != gemini.selection()) throw new AiUnavailableException();

        return searches.nearest(VectorSearch.Semantic.builder()
                .value(new VectorValue(embedding, InputValidation.AI_DIMENSIONS))
                .limit(limit)
                .model(selection.embeddingModel())
                .budget(request.budget())
                .build());
    }

    private static String embeddingInput(String query, String model) {
        return model.equals("gemini-embedding-001") ? query : "task: search result | query: " + query;
    }
}
