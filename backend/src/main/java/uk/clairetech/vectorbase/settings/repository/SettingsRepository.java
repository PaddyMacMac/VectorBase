package uk.clairetech.vectorbase.settings.repository;

import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;
import uk.clairetech.vectorbase.ai.model.ModelSelection;
import uk.clairetech.vectorbase.settings.model.DatabaseCheck;

@Repository
@RequiredArgsConstructor
public class SettingsRepository {
    private final JdbcClient jdbc;

    public Optional<ModelSelection> findSelection() {
        var sql = """
                SELECT chat_model, embedding_model
                FROM vectorbase_models
                WHERE singleton
                """;
        return jdbc.sql(sql).query(ModelSelection.class).optional();
    }

    public void saveSelection(ModelSelection selection) {
        var sql = """
                INSERT INTO vectorbase_models (singleton, chat_model, embedding_model)
                VALUES (true, :chat, :embedding)
                ON CONFLICT (singleton) DO UPDATE
                SET chat_model = EXCLUDED.chat_model, embedding_model = EXCLUDED.embedding_model
                """;
        jdbc.sql(sql)
                .param("chat", selection.chatModel())
                .param("embedding", selection.embeddingModel())
                .update();
    }

    public Optional<DatabaseCheck> checkDatabase() {
        var sql = """
                SELECT current_database() AS database_name, extversion AS extension_version,
                       CAST('[1,0,0]' AS vector) <=> CAST('[0,1,0]' AS vector) AS distance
                FROM pg_extension
                WHERE extname = 'vector'
                """;
        return jdbc.sql(sql).query(DatabaseCheck.class).optional();
    }
}
