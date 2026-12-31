package uk.clairetech.vectorbase.ai.integration;

import uk.clairetech.vectorbase.ai.model.ModelProbe;
import uk.clairetech.vectorbase.ai.model.ModelSelection;
import com.google.genai.Client;
import com.google.genai.types.HttpOptions;
import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.CopyOnWriteArrayList;
import org.junit.jupiter.api.*;
import static org.junit.jupiter.api.Assertions.*;

class GeminiGatewayTest {

    private HttpServer server;
    private GeminiGateway ai;
    private final CopyOnWriteArrayList<String> requests = new CopyOnWriteArrayList<>();

    @BeforeEach
    void start() throws Exception {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            var body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            String path = exchange.getRequestURI().getPath();
            requests.add(path + " " + body);
            if (path.contains("blocked-")) {
                byte[] error = """
                {"error":{"code":403,"message":"Fixture access denied","status":"PERMISSION_DENIED"}}
                """.getBytes(StandardCharsets.UTF_8);
                exchange.getResponseHeaders().set("Content-Type", "application/json");
                exchange.sendResponseHeaders(403, error.length);
                exchange.getResponseBody().write(error);
                exchange.close();
                return;
            }
            String vector = "[1" + ",0".repeat(767) + "]";
            String response;
            if (path.endsWith("/models")) {
                var query = exchange.getRequestURI().getQuery();
                response =
                    query != null && query.contains("pageToken=more")
                        ? """
                          {"models":[{"name":"models/gemini-embedding-2","supportedGenerationMethods":["embedContent"]},
                                     {"name":"models/gemini-flash","supportedGenerationMethods":["generateContent"]}]}
                          """
                        : """
                          {"models":[{"name":"models/gemini-flash","supportedGenerationMethods":["generateContent"]},
                                     {"name":"models/gemini-image","supportedGenerationMethods":["generateContent"]},
                                     {"name":"models/gemini-audio","supportedGenerationMethods":["generateContent"]},
                                     {"name":"other","supportedGenerationMethods":["embedContent"]}],
                           "nextPageToken":"more"}
                          """;
            } else if (path.endsWith(":batchEmbedContents")) response =
                "{\"embeddings\":[{\"values\":" + vector + "}]}";
            else if (path.endsWith(":embedContent")) response = "{\"embedding\":{\"values\":" + vector + "}}";
            else response = """
            {"candidates":[{"content":{"role":"model","parts":[{"text":"Try Apple."}]},"finishReason":"STOP"}],
             "usageMetadata":{"promptTokenCount":42,"candidatesTokenCount":4,"totalTokenCount":46}}
            """;
            var data = response.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, data.length);
            exchange.getResponseBody().write(data);
            exchange.close();
        });
        server.start();
        var client = Client.builder()
            .apiKey("local-test-placeholder")
            .vertexAI(false)
            .httpOptions(
                HttpOptions.builder()
                    .apiVersion("v1beta")
                    .timeout(3000)
                    .baseUrl("http://127.0.0.1:" + server.getAddress().getPort())
                    .build()
            )
            .build();
        ai = new GeminiGateway(client, new ModelSelection("gemini-3.5-flash-lite", "gemini-embedding-2"));
    }

    @AfterEach
    void close() {
        ai.close();
        server.stop(0);
    }

    @Test
    void sendsDimensionsAndText() {
        assertEquals(768, ai.embed("apple").length);
        assertTrue(requests.getFirst().contains("apple"));
        assertTrue(requests.getFirst().contains("768"));
        assertTrue(requests.getFirst().contains("gemini-embedding-2"));
    }

    @Test
    void callsChatWithSystemAndUserContext() {
        assertEquals("Try Apple.", ai.answer("sample context"));
        assertTrue(requests.getFirst().contains("sample context"));
        assertTrue(requests.getFirst().contains("ClaireTech"));
    }

    @Test
    void checkRunsBothDraftModelsWithoutActivatingThem() {
        var previous = ai.selection();
        var check = ai.probe(new ModelSelection("gemini-3.6-flash", "gemini-embedding-001"));
        assertTrue(check.chatOk() && check.embeddingOk());
        assertTrue(requests.stream().anyMatch(r -> r.contains("gemini-3.6-flash")));
        assertTrue(requests.stream().anyMatch(r -> r.contains("gemini-embedding-001")));
        assertSame(previous, ai.selection());
    }

    @Test
    void reportsIndependentFailuresWithoutSwitchingOrReturningProviderErrors() {
        var original = ai.selection();
        var onlyChat = ai.probe(new ModelSelection(original.chatModel(), "blocked-embedding"));
        assertEquals(new ModelProbe(true, false), onlyChat);
        var onlyVector = ai.probe(new ModelSelection("blocked-chat", original.embeddingModel()));
        assertEquals(new ModelProbe(false, true), onlyVector);
        assertSame(original, ai.selection());
    }

    @Test
    void discoversMultiplePagesWithoutDuplicatesOrMediaModels() {
        var found = ai.availableModels();
        assertEquals(java.util.List.of("gemini-flash"), found.chats());
        assertEquals(java.util.List.of("gemini-embedding-2"), found.embeddings());
        assertEquals(2, requests.size());
    }
}
