package uk.clairetech.vectorbase.catalogue.service;

import java.math.BigDecimal;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;
import uk.clairetech.vectorbase.ai.integration.GeminiGateway;
import uk.clairetech.vectorbase.catalogue.exception.ProductConflictException;
import uk.clairetech.vectorbase.catalogue.exception.ProductNotFoundException;
import uk.clairetech.vectorbase.catalogue.model.NewProduct;
import uk.clairetech.vectorbase.catalogue.model.Product;
import uk.clairetech.vectorbase.catalogue.repository.ProductRepository;
import uk.clairetech.vectorbase.shared.validation.InputValidation;

@Service
@RequiredArgsConstructor
public class ProductService {
    private final ProductRepository products;
    private final GeminiGateway gemini;

    public List<Product> list() {
        return List.copyOf(products.findAll(gemini.selection().embeddingModel()));
    }

    public Product get(long id) {
        return products.findById(id, gemini.selection().embeddingModel())
                .orElseThrow(ProductNotFoundException::new);
    }

    public Product create(NewProduct request) {
        var product = validated(request);
        try {
            return products.create(product, gemini.selection().embeddingModel());
        } catch (DuplicateKeyException exception) {
            throw new ProductConflictException(exception);
        }
    }

    public int updatePrice(long id, BigDecimal price) {
        return products.updatePrice(id, InputValidation.price(price));
    }

    public int updateDescription(long id, String description) {
        return products.updateDescription(id, InputValidation.description(description));
    }

    public int delete(long id) {
        return products.delete(id);
    }

    private static NewProduct validated(NewProduct request) {
        var embedding = request.embedding();
        if (embedding != null) {
            InputValidation.validateVector(embedding, InputValidation.MANUAL_DIMENSIONS);
        }
        return request.toBuilder()
                .name(InputValidation.text(request.name(), InputValidation.NAME_LENGTH))
                .price(InputValidation.price(request.price()))
                .description(InputValidation.description(request.description()))
                .build();
    }
}
