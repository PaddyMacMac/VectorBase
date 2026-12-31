package uk.clairetech.vectorbase.indexing.model;

import lombok.Builder;

@Builder
public record IndexCounts(long total, long indexed, long pending, long forced) {}
