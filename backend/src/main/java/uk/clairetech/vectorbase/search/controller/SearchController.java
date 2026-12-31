package uk.clairetech.vectorbase.search.controller;

import jakarta.validation.Valid;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import uk.clairetech.vectorbase.catalogue.service.ProductService;
import uk.clairetech.vectorbase.search.model.Hit;
import uk.clairetech.vectorbase.search.model.SearchRequest;
import uk.clairetech.vectorbase.search.service.SearchService;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class SearchController {
    private final SearchService searches;
    private final ProductService products;

    @PostMapping(value = "/products/search", consumes = "application/json")
    public List<Hit> manual(@RequestBody float[] coordinates, @RequestParam(defaultValue = "2") int limit) {
        return searches.manual(coordinates, limit);
    }

    @GetMapping("/products/{id}/similar")
    public List<Hit> similar(@PathVariable long id) {
        return searches.similar(products.get(id));
    }

    @PostMapping(value = "/ai/search", consumes = "application/json")
    public List<Hit> semantic(@Valid @RequestBody SearchRequest request) {
        return searches.search(request);
    }
}
