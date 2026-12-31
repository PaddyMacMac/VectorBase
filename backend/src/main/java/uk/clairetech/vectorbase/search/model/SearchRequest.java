package uk.clairetech.vectorbase.search.model;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

public record SearchRequest(@NotBlank @Size(max = 1200) String text, BigDecimal budget, @Min(1) @Max(20) Integer limit) {}
