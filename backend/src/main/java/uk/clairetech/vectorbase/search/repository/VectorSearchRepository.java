package uk.clairetech.vectorbase.search.repository;

import java.util.Arrays;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import uk.clairetech.vectorbase.indexing.repository.EmbeddingSql;
import uk.clairetech.vectorbase.search.model.Hit;
import uk.clairetech.vectorbase.search.model.VectorSearch;

@Repository
@RequiredArgsConstructor
public class VectorSearchRepository {
    private static final String MANUAL_CONDITION = "embedding IS NOT NULL AND vector_norm(embedding) > 0";

    private final JdbcClient jdbc;

    public List<Hit> nearest(VectorSearch search) {
        var statement = switch (search) {
            case VectorSearch.Manual manual -> manualStatement(manual);
            case VectorSearch.Semantic semantic -> semanticStatement(semantic);
        };
        return statement
                .param("vector", Arrays.toString(search.value().toArray()))
                .param("limit", search.limit())
                .query(Hit.class)
                .list();
    }

    public List<Hit> similar(long id, String model) {
        // Recheck the source in this statement: a concurrent edit can invalidate its vector
        // between the product lookup and this ranking query.
        var sql = """
                WITH current_products AS (
                    SELECT id, name, price, description, ai_embedding
                    FROM products
                    WHERE %s
                )
                SELECT candidate.id, candidate.name, candidate.price, candidate.description,
                       candidate.ai_embedding <=> source.ai_embedding AS distance
                FROM current_products source
                JOIN current_products candidate ON candidate.id <> source.id
                WHERE source.id = :id
                ORDER BY distance, candidate.id
                LIMIT 5
                """.formatted(EmbeddingSql.CURRENT);
        return jdbc.sql(sql).param("id", id).param("model", model).query(Hit.class).list();
    }

    private JdbcClient.StatementSpec manualStatement(VectorSearch.Manual search) {
        if (search.excludedId() == null) {
            return jdbc.sql(rankedSql("embedding", MANUAL_CONDITION));
        }
        return jdbc.sql(rankedSql("embedding", MANUAL_CONDITION + " AND id <> :id"))
                .param("id", search.excludedId());
    }

    private JdbcClient.StatementSpec semanticStatement(VectorSearch.Semantic search) {
        var condition = search.budget() == null
                ? EmbeddingSql.CURRENT
                : EmbeddingSql.CURRENT + " AND price <= :budget";
        var statement = jdbc.sql(rankedSql("ai_embedding", condition)).param("model", search.model());
        return search.budget() == null ? statement : statement.param("budget", search.budget());
    }

    // Only fixed column names and conditions from this class reach the SQL text.
    private static String rankedSql(String column, String condition) {
        return """
                SELECT id, name, price, description, %s <=> CAST(:vector AS vector) AS distance
                FROM products
                WHERE %s
                ORDER BY distance, id
                LIMIT :limit
                """.formatted(column, condition);
    }
}
