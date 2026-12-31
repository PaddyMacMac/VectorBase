package uk.clairetech.vectorbase.indexing.repository;

import java.sql.Types;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import uk.clairetech.vectorbase.indexing.model.IndexCounts;
import uk.clairetech.vectorbase.indexing.model.PendingEmbedding;

@Repository
@RequiredArgsConstructor
public class EmbeddingRepository {
    private final JdbcClient jdbc;

    public List<PendingEmbedding> findPending(String model) {
        var sql = """
                SELECT id, %s AS input, CAST(:model AS text) AS model, ai_refresh AS token
                FROM products
                WHERE ai_refresh IS NOT NULL OR NOT %s
                ORDER BY id
                LIMIT 8
                """.formatted(EmbeddingSql.INPUT, EmbeddingSql.CURRENT);
        return jdbc.sql(sql).param("model", model).query(PendingEmbedding.class).list();
    }

    public void saveEmbedding(PendingEmbedding pending, float[] embedding) {
        // Ignore stale completions after edits, deletions or new refresh requests.
        var sql = """
                UPDATE products
                SET ai_embedding = CAST(:vector AS vector), ai_input = :input, ai_model = :model, ai_refresh = NULL
                WHERE id = :id
                  AND %s = :input
                  AND ai_refresh IS NOT DISTINCT FROM CAST(:token AS text)
                """.formatted(EmbeddingSql.INPUT);
        jdbc.sql(sql)
                .param("id", pending.id())
                .param("token", pending.token(), Types.VARCHAR)
                .param("input", pending.input())
                .param("model", pending.model())
                .param("vector", Arrays.toString(embedding))
                .update();
    }

    public IndexCounts counts(String model) {
        var sql = """
                SELECT count(*) AS total,
                       count(*) FILTER (WHERE %s) AS indexed,
                       count(*) FILTER (WHERE ai_refresh IS NOT NULL OR NOT %s) AS pending,
                       count(ai_refresh) AS forced
                FROM products
                """.formatted(EmbeddingSql.CURRENT, EmbeddingSql.CURRENT);
        return jdbc.sql(sql).param("model", model).query(IndexCounts.class).single();
    }

    public void requestRefresh() {
        jdbc.sql("UPDATE products SET ai_refresh = :token")
                .param("token", UUID.randomUUID().toString())
                .update();
    }
}
