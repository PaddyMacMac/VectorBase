package uk.clairetech.vectorbase.ai.model;

import jakarta.validation.constraints.NotBlank;

public record ModelSelection(@NotBlank String chatModel, @NotBlank String embeddingModel) {}
