package uk.clairetech.vectorbase.ai.integration;

import com.google.genai.Client;
import org.springframework.ai.google.genai.GoogleGenAiChatModel;
import org.springframework.ai.google.genai.GoogleGenAiChatOptions;
import org.springframework.ai.google.genai.embedding.GoogleGenAiEmbeddingConnectionDetails;
import org.springframework.ai.google.genai.text.GoogleGenAiTextEmbeddingModel;
import org.springframework.ai.google.genai.text.GoogleGenAiTextEmbeddingOptions;
import org.springframework.core.retry.RetryPolicy;
import org.springframework.core.retry.RetryTemplate;
import uk.clairetech.vectorbase.ai.model.ModelSelection;
import uk.clairetech.vectorbase.shared.validation.InputValidation;

/** The Spring AI models built for one selection. Both models are null when no key is configured. */
record GeminiModels(ModelSelection selection, GoogleGenAiChatModel chat, GoogleGenAiTextEmbeddingModel embeddings) {
    private static final int MAXIMUM_OUTPUT_TOKENS = 2048;

    static GeminiModels create(Client client, ModelSelection selection) {
        if (client == null) return new GeminiModels(selection, null, null);
        var retry = new RetryTemplate(RetryPolicy.withMaxRetries(0));
        var connection = GoogleGenAiEmbeddingConnectionDetails.builder().genAiClient(client).build();
        var embeddingOptions = GoogleGenAiTextEmbeddingOptions.builder()
                .model(selection.embeddingModel())
                .dimensions(InputValidation.AI_DIMENSIONS)
                .build();
        var chatOptions = GoogleGenAiChatOptions.builder()
                .model(selection.chatModel())
                .maxOutputTokens(MAXIMUM_OUTPUT_TOKENS)
                .build();
        var chat = GoogleGenAiChatModel.builder()
                .genAiClient(client)
                .retryTemplate(retry)
                .options(chatOptions)
                .build();
        return new GeminiModels(selection, chat, new GoogleGenAiTextEmbeddingModel(connection, embeddingOptions, retry));
    }
}
