package uk.clairetech.vectorbase.ai.model;

import lombok.Builder;

@Builder
public record AiStatus(boolean enabled, boolean paused, String chatModel, String embeddingModel, int dimensions) {}
