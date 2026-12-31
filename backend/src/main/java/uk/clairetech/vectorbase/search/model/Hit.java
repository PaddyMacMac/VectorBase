package uk.clairetech.vectorbase.search.model;

import java.math.BigDecimal;
import lombok.Builder;

@Builder
public record Hit(long id, String name, BigDecimal price, String description, double distance) {}
