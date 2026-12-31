package uk.clairetech.vectorbase.settings.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataAccessException;
import org.springframework.stereotype.Service;
import uk.clairetech.vectorbase.settings.exception.DatabaseCheckException;
import uk.clairetech.vectorbase.settings.model.DatabaseCheck;
import uk.clairetech.vectorbase.settings.repository.SettingsRepository;

@Slf4j
@Service
@RequiredArgsConstructor
public class DatabaseCheckService {
    private static final String FAILURE = "The pgvector check failed.";

    private final SettingsRepository repository;

    public DatabaseCheck check() {
        try {
            return repository.checkDatabase()
                    .filter(DatabaseCheckService::hasExpectedDistance)
                    .orElseThrow(() -> new DatabaseCheckException(FAILURE));
        } catch (DataAccessException exception) {
            log.warn("Database check failed: {}", exception.getClass().getSimpleName());
            throw new DatabaseCheckException(FAILURE);
        }
    }

    // Orthogonal vectors have a cosine distance of exactly one.
    private static boolean hasExpectedDistance(DatabaseCheck check) {
        return Double.isFinite(check.distance()) && Math.abs(check.distance() - 1) <= 0.000001;
    }
}
