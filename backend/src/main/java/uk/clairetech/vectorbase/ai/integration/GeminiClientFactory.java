package uk.clairetech.vectorbase.ai.integration;

import com.google.genai.Client;
import com.google.genai.types.HttpOptions;

final class GeminiClientFactory {
    private static final int TIMEOUT_MILLISECONDS = 45_000;

    private GeminiClientFactory() {}

    static Client connect(String key) {
        return Client.builder()
                .vertexAI(false)
                .apiKey(key.strip())
                .httpOptions(HttpOptions.builder()
                        .apiVersion("v1beta")
                        .timeout(TIMEOUT_MILLISECONDS)
                        .build())
                .build();
    }
}
