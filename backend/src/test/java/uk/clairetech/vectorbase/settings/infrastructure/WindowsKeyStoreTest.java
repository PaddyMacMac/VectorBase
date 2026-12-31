package uk.clairetech.vectorbase.settings.infrastructure;

import uk.clairetech.vectorbase.settings.exception.KeyStorageException;
import java.nio.file.Files;
import java.nio.file.Path;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledOnOs;
import org.junit.jupiter.api.condition.OS;
import org.junit.jupiter.api.io.TempDir;
import static org.junit.jupiter.api.Assertions.*;

class WindowsKeyStoreTest {

    @Test
    @EnabledOnOs(OS.WINDOWS)
    void replacesOnlyTheProtectedFile(@TempDir Path directory) throws Exception {
        Path file = directory.resolve("gemini.dpapi");
        new WindowsKeyStore().save("fixture-first-value", directory);
        String initial = Files.readString(file);
        assertTrue(initial.matches("(?i)[a-f0-9]{64,}"));
        new WindowsKeyStore().save("fixture-second-value", directory);
        String replacement = Files.readString(file);
        assertTrue(replacement.matches("(?i)[a-f0-9]{64,}"));
        assertNotEquals(initial, replacement);
        try (var files = Files.list(directory)) {
            assertEquals(1, files.count());
        }
    }

    @Test
    void invalidDirectoryDoesNotExposeValue(@TempDir Path directory) throws Exception {
        var file = Files.createFile(directory.resolve("not-a-directory"));
        String sentinel = "fixture-invalid-path";
        var failure = assertThrows(KeyStorageException.class, () -> new WindowsKeyStore().save(sentinel, file));
        assertFalse(failure.getMessage().contains(sentinel));
        assertEquals(0, Files.size(file));
    }
}
