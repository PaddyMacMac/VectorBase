package uk.clairetech.vectorbase.indexing.model;

import lombok.Builder;

@Builder
public record PendingEmbedding(long id, String input, String model, String token) {}
