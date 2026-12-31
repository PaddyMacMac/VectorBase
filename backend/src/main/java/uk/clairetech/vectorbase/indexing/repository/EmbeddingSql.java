package uk.clairetech.vectorbase.indexing.repository;

/** SQL fragments, using the :model parameter, that define whether a stored embedding is still valid. */
public final class EmbeddingSql {
    // Include the exact embedded text and model so edits and model changes invalidate old rows.
    static final String INPUT = """
            (CASE WHEN :model = 'gemini-embedding-001' THEN name || ' ' || description
                  ELSE 'title: ' || name || ' | text: ' || name || ' ' || description END)
            """.strip();

    public static final String CURRENT = """
            (ai_embedding IS NOT NULL AND ai_model IS NOT DISTINCT FROM :model
             AND ai_input IS NOT DISTINCT FROM %s)
            """.formatted(INPUT).strip();

    private EmbeddingSql() {}
}
