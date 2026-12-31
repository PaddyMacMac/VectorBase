package uk.clairetech.vectorbase.catalogue.controller;

import jakarta.validation.Valid;
import java.math.BigDecimal;
import java.net.URI;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import uk.clairetech.vectorbase.catalogue.model.DescriptionUpdate;
import uk.clairetech.vectorbase.catalogue.model.NewProduct;
import uk.clairetech.vectorbase.catalogue.model.Product;
import uk.clairetech.vectorbase.catalogue.service.ProductService;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {
    private final ProductService products;

    @GetMapping
    public List<Product> list() {
        return products.list();
    }

    @GetMapping("/{id}")
    public Product findById(@PathVariable long id) {
        return products.get(id);
    }

    @PostMapping(consumes = "application/json")
    public ResponseEntity<Product> create(@Valid @RequestBody NewProduct request) {
        var created = products.create(request);
        return ResponseEntity.created(URI.create("/api/products/" + created.id())).body(created);
    }

    @PutMapping("/{id}/price")
    public ResponseEntity<Void> updatePrice(@PathVariable long id, @RequestParam BigDecimal price) {
        return mutationResponse(products.updatePrice(id, price));
    }

    @PutMapping(value = "/{id}/description", consumes = "application/json")
    public ResponseEntity<Void> updateDescription(
            @PathVariable long id, @Valid @RequestBody DescriptionUpdate request) {
        return mutationResponse(products.updateDescription(id, request.description()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable long id) {
        return mutationResponse(products.delete(id));
    }

    private static ResponseEntity<Void> mutationResponse(int affectedRows) {
        return affectedRows == 0 ? ResponseEntity.notFound().build() : ResponseEntity.noContent().build();
    }
}
