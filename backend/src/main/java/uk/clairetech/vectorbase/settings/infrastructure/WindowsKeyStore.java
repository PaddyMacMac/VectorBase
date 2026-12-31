package uk.clairetech.vectorbase.settings.infrastructure;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.concurrent.TimeUnit;
import org.springframework.stereotype.Component;
import uk.clairetech.vectorbase.settings.exception.KeyStorageException;

/** Encrypt with Windows user DPAPI. Only ciphertext is allowed to reach disk. */
@Component
public class WindowsKeyStore {

    private static final String PROTECT = """
    $ErrorActionPreference = 'Stop'
    Import-Module "$PSHOME/Modules/Microsoft.PowerShell.Security/Microsoft.PowerShell.Security.psd1"
    $k = ConvertTo-SecureString ([Console]::In.ReadLine()) -AsPlainText -Force
    try { [Console]::Out.Write((ConvertFrom-SecureString -SecureString $k)) }
    finally { $k.Dispose() }
    """;

    public void save(String key) {
        String local = System.getenv("LOCALAPPDATA");
        if (local == null || local.isBlank()) throw failure();
        save(key, Path.of(local, "ClaireTech", "Vectorbase"));
    }

    public void save(String key, Path directory) {
        try {
            Path powershell = Path.of(
                System.getenv("SystemRoot"),
                "System32",
                "WindowsPowerShell",
                "v1.0",
                "powershell.exe"
            );

            Files.createDirectories(directory);
            Path temp = Files.createTempFile(directory, ".gemini-", ".tmp");
            try {
                protect(powershell, key, temp);
                Files.move(
                    temp,
                    directory.resolve("gemini.dpapi"),
                    StandardCopyOption.ATOMIC_MOVE,
                    StandardCopyOption.REPLACE_EXISTING
                );
            } finally {
                Files.deleteIfExists(temp);
            }
        } catch (InterruptedException interrupted) {
            Thread.currentThread().interrupt();
            throw failure();
        } catch (IOException | RuntimeException unavailable) {
            throw failure();
        }
    }

    private static void protect(Path executable, String key, Path output)
        throws IOException, InterruptedException
    {
        var builder = new ProcessBuilder(
            executable.toString(),
            "-NoProfile",
            "-NonInteractive",
            "-Command",
            PROTECT
        )
            .redirectOutput(output.toFile())
            .redirectError(ProcessBuilder.Redirect.DISCARD);
        // The parent might be PowerShell 7. Resolve Windows PowerShell modules from its own installation.
        builder.environment().remove("PSModulePath");
        Process process = builder.start();
        try {
            try (var input = process.getOutputStream()) {
                input.write((key + "\n").getBytes(StandardCharsets.US_ASCII));
            }
            if (
                !process.waitFor(20, TimeUnit.SECONDS) ||
                process.exitValue() != 0 ||
                !Files.readString(output).matches("(?i)[a-f0-9]{64,}")
            ) throw new IOException();
        } finally {
            if (process.isAlive()) process.destroyForcibly();
        }
    }

    private static KeyStorageException failure() {
        return new KeyStorageException("Could not store this key. Check Windows PowerShell and your Windows profile.");
    }
}
