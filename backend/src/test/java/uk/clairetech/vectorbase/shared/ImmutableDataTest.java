package uk.clairetech.vectorbase.shared;

import uk.clairetech.vectorbase.assistant.model.ChatRequest;
import uk.clairetech.vectorbase.assistant.model.Turn;
import uk.clairetech.vectorbase.catalogue.model.Product;
import uk.clairetech.vectorbase.search.model.VectorSearch;
import uk.clairetech.vectorbase.search.model.VectorValue;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ImmutableDataTest {
    @Test
    void productOwnsItsEmbedding() {
        float[] vector = {1, 2, 3};
        var product = Product.builder()
            .id(1)
            .name("Apple")
            .price(BigDecimal.ONE)
            .description("Fruit")
            .embedding(vector)
            .indexed(true)
            .build();
        vector[0] = 9;
        product.embedding()[1] = 9;
        assertArrayEquals(new float[]{1, 2, 3}, product.embedding());
    }

    @Test
    void searchOwnsItsVector() {
        float[] vector = {1, 2, 3};
        var search = new VectorSearch.Manual(vector, 5, null);
        vector[0] = 9;
        search.value().toArray()[1] = 9;
        assertArrayEquals(new float[]{1, 2, 3}, search.value().toArray());
    }

    @Test
    void canonicalSearchConstructorRejectsWrongDimensions() {
        var vector = new VectorValue(new float[] {1, 2, 3}, 3);
        assertThrows(IllegalArgumentException.class, () -> VectorSearch.Semantic.builder()
            .value(vector)
            .limit(5)
            .model("model")
            .build());
    }

    @Test
    void questionOwnsItsHistoryWithoutChangingValidation() {
        var history = new ArrayList<>(List.of(new Turn("user", "Fruit")));
        var question = new ChatRequest("Apple", history, null);
        history.clear();
        assertEquals(1, question.history().size());
        assertThrows(UnsupportedOperationException.class, () -> question.history().clear());
    }
}
