package uk.clairetech.vectorbase.catalogue;

import uk.clairetech.vectorbase.ai.integration.GeminiGateway;
import uk.clairetech.vectorbase.ai.model.ModelCatalogue;
import uk.clairetech.vectorbase.ai.model.ModelProbe;
import uk.clairetech.vectorbase.ai.model.ModelSelection;
import uk.clairetech.vectorbase.catalogue.repository.ProductRepository;
import uk.clairetech.vectorbase.configuration.CatalogueProperties;
import uk.clairetech.vectorbase.indexing.repository.EmbeddingRepository;
import uk.clairetech.vectorbase.indexing.service.EmbeddingWorker;
import uk.clairetech.vectorbase.search.repository.VectorSearchRepository;
import uk.clairetech.vectorbase.settings.exception.ConfigurationConflictException;
import uk.clairetech.vectorbase.settings.model.ModelUpdate;
import uk.clairetech.vectorbase.settings.service.SettingsService;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Primary;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import org.testcontainers.DockerClientFactory;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;
import static org.junit.jupiter.api.Assertions.*;
import static org.junit.jupiter.api.Assumptions.assumeTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest(properties = { "catalogue.key=", "catalogue.initial-delay=3600000" })
@AutoConfigureMockMvc
@Transactional
class ProductApiIntegrationTest {

    private static PostgreSQLContainer db;
    private static final String port = System.getenv("VECTORBASE_TEST_PORT");

    @BeforeAll
    static void startDatabase() {
        if (port != null) {
            if (!port.matches("[0-9]{1,5}")) throw new IllegalArgumentException("Invalid test port");
            return;
        }
        assumeTrue(
            DockerClientFactory.instance().isDockerAvailable(),
            "Docker or VECTORBASE_TEST_PORT required"
        );
        db = new PostgreSQLContainer(
            DockerImageName.parse("pgvector/pgvector:pg16").asCompatibleSubstituteFor("postgres")
        );
        db.start();
    }

    @AfterAll
    static void stopDatabase() {
        if (db != null) db.stop();
    }

    @DynamicPropertySource
    static void configure(DynamicPropertyRegistry registry) {
        if (port != null) {
            registry.add(
                "spring.datasource.url",
                () -> "jdbc:postgresql://127.0.0.1:" + port + "/vectorbase_test"
            );
            registry.add("spring.datasource.username", () -> "vectorbase_test");
            registry.add("spring.datasource.password", () -> System.getenv("VECTORBASE_TEST_PASSWORD"));
            return;
        }
        registry.add("spring.datasource.url", db::getJdbcUrl);
        registry.add("spring.datasource.username", db::getUsername);
        registry.add("spring.datasource.password", db::getPassword);
    }

    @TestConfiguration
    static class TestModels {

        @Primary
        @Bean
        GeminiGateway sampleModel() {
            return new GeminiGateway(CatalogueProperties.builder().key("").chatModel("fixture").embeddingModel("fixture").keyMode("normal").build()) {
                @Override
                public ModelCatalogue availableModels() {
                    return new ModelCatalogue(
                        java.util.List.of("fixture", "gemini-3.6-flash"),
                        java.util.List.of("fixture", "gemini-embedding-001")
                    );
                }

                @Override
                public boolean enabled() {
                    return true;
                }

                @Override
                public ModelProbe probe(ModelSelection selection) {
                    return new ModelProbe(true, true);
                }

                @Override
                public float[] embed(String text) {
                    var result = new float[768];
                    result[text.contains("nails") ? 1 : 0] = 1;
                    return result;
                }

                @Override
                public String answer(String context) {
                    return context.contains("Hammer") ? "Hammer" : "No";
                }
            };
        }
    }

    @Autowired
    MockMvc api;

    @Autowired
    EmbeddingWorker worker;

    @Autowired
    ProductRepository products;
    @Autowired
    VectorSearchRepository searches;
    @Autowired
    EmbeddingRepository embeddings;

    @Test
    void staleSourceDoesNotProduceNullDistances() {
        worker.index();
        var source = products.findAll(gemini.selection().embeddingModel()).getFirst();
        assertFalse(searches.similar(source.id(), gemini.selection().embeddingModel()).isEmpty());
        products.updateDescription(source.id(), "Updated while the request was running");
        assertTrue(searches.similar(source.id(), gemini.selection().embeddingModel()).isEmpty());
        assertTrue(searches.similar(-1, gemini.selection().embeddingModel()).isEmpty());
    }

    @Test
    void staleEmbeddingCannotClearNewRefresh() {
        embeddings.requestRefresh();
        var pending = embeddings.findPending(gemini.selection().embeddingModel()).getFirst();
        embeddings.requestRefresh();
        embeddings.saveEmbedding(pending, gemini.embed(pending.input()));
        assertEquals(embeddings.counts(gemini.selection().embeddingModel()).total(), embeddings.counts(gemini.selection().embeddingModel()).forced());
        worker.index();
        assertEquals(0, embeddings.counts(gemini.selection().embeddingModel()).forced());
    }

    @Test
    void editsInvalidateInFlightEmbedding() {
        embeddings.requestRefresh();
        var pending = embeddings.findPending(gemini.selection().embeddingModel()).getFirst();
        products.updateDescription(pending.id(), "Changed after the batch was read");
        embeddings.saveEmbedding(pending, gemini.embed(pending.input()));
        assertFalse(products.findById(pending.id(), gemini.selection().embeddingModel()).orElseThrow().indexed());
    }

    @Test
    void apiRejectsInvalidInputsAndMissingProducts() throws Exception {
        api.perform(get("/api/products/999999999")).andExpect(status().isNotFound());
        api.perform(
            post("/api/products/search").contentType("application/json").content("[0,0,0]")
        ).andExpect(status().isBadRequest());
        api.perform(
            post("/api/ai/search")
                .contentType("application/json")
                .content("{\"text\":\"fruit\",\"limit\":21}")
        ).andExpect(status().isBadRequest());
        api.perform(
            post("/api/ai/chat")
                .contentType("application/json")
                .content("{\"text\":\"fruit\",\"history\":[null]}")
        ).andExpect(status().isBadRequest());
    }

    @Test
    void lifecycle() throws Exception {
        api.perform(
            post("/api/products")
                .contentType("application/json")
                .content("{\"name\":\"Pear\",\"price\":1.25,\"description\":\"Fresh fruit\"}")
        )
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.indexed").value(false));
        var pear = products
            .findAll(gemini.selection().embeddingModel())
            .stream()
            .filter(p -> p.name().equals("Pear"))
            .findFirst()
            .orElseThrow();
        worker.index();
        assertTrue(embeddings.findPending(gemini.selection().embeddingModel()).isEmpty());
        assertTrue(products.findById(pear.id(), gemini.selection().embeddingModel()).orElseThrow().indexed());
        api.perform(get("/api/products/" + pear.id() + "/similar"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].distance").value(0.0));
        api.perform(put("/api/products/" + pear.id() + "/price").param("price", "1.55")).andExpect(
            status().isNoContent()
        );
        assertTrue(embeddings.findPending(gemini.selection().embeddingModel()).isEmpty());
        api.perform(
            put("/api/products/" + pear.id() + "/description")
                .contentType("application/json")
                .content("{\"description\":\"Green fruit\"}")
        ).andExpect(status().isNoContent());
        assertFalse(products.findById(pear.id(), gemini.selection().embeddingModel()).orElseThrow().indexed());
        api.perform(delete("/api/products/" + pear.id())).andExpect(status().isNoContent());
    }

    @Test
    void credentialParsingReturnsOnlySafeErrors() throws Exception {
        var result = api
            .perform(
                post("/api/ai/settings/key")
                    .header("Host", "127.0.0.1:5173")
                    .header("Origin", "http://127.0.0.1:5173")
                    .contentType("application/json")
                    .content(
                        """
                        {"key":"secret-sentinel","save":"secret-sentinel"}
                        """
                    )
            )
            .andExpect(status().isBadRequest())
            .andReturn();
        assertFalse(result.getResponse().getContentAsString().contains("secret-sentinel"));
    }

    @Test
    void vectorAndChat() throws Exception {
        worker.index();
        api.perform(post("/api/products/search").contentType("application/json").content("[1,0.9,0]"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].name").value("Apple"));
        api.perform(post("/api/ai/search").contentType("application/json").content("{\"text\":\"nails\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].name").value("Hammer"));
        api.perform(
            post("/api/ai/search")
                .contentType("application/json")
                .content("{\"text\":\"fruit\",\"budget\":0.35}")
        )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].name").value("Banana"));
        api.perform(
            post("/api/ai/chat").contentType("application/json").content("{\"text\":\"drive nails\"}")
        )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.reply").value("Hammer"));
    }

    @Autowired
    SettingsService settings;

    @Autowired
    GeminiGateway gemini;

    @Test
    void checksConnectionAndRefreshesWithoutLosingVectors() throws Exception {
        worker.index();
        int n = products.findAll(gemini.selection().embeddingModel()).size();
        api.perform(get("/api/ai/settings/database"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.distance").value(1.0))
            .andExpect(jsonPath("$.extensionVersion").exists());
        api.perform(get("/api/ai/settings"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.counts.indexed").value(n))
            .andExpect(jsonPath("$.key").doesNotExist());
        api.perform(
            post("/api/ai/settings/test")
                .contentType("application/json")
                .content("{\"chatModel\":\"fixture\",\"embeddingModel\":\"fixture\"}")
        )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.chatOk").value(true));
        String refresh = "{\"embeddingModel\":\"fixture\",\"confirm\":true}";
        api.perform(post("/api/ai/settings/regenerate").contentType("application/json").content(refresh))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.counts.forced").value(n))
            .andExpect(jsonPath("$.counts.indexed").value(n));
        api.perform(
            post("/api/ai/settings/regenerate").contentType("application/json").content(refresh)
        ).andExpect(status().isConflict());
        worker.index();
        assertEquals(0, embeddings.counts(gemini.selection().embeddingModel()).pending());
    }

    @Test
    void changesAreGuardedAndPersisted() throws Exception {
        worker.index();
        var initial = gemini.selection();
        var other = new ModelSelection("gemini-3.6-flash", "gemini-embedding-001");
        var choice = new ModelUpdate(other, true);
        try {
            api.perform(
                put("/api/ai/settings")
                    .contentType("application/json")
                    .content("{\"selection\":{\"chatModel\":\"bad\",\"embeddingModel\":\"fixture\"}}")
            ).andExpect(status().isBadRequest());
            assertThrows(ConfigurationConflictException.class, () ->
                settings.update(new ModelUpdate(other, false))
            );
            settings.update(choice);
            assertEquals(0, embeddings.counts(gemini.selection().embeddingModel()).indexed());
            gemini.select(initial);
            settings.restore();
            assertEquals(other, gemini.selection());
            worker.index();
            assertEquals(0, embeddings.counts(gemini.selection().embeddingModel()).pending());
        } finally {
            settings.update(new ModelUpdate(initial, true));
            worker.index();
        }
    }

    @Test
    void retryReportsCurrentStatus() throws Exception {
        api.perform(get("/api/ai/status"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.enabled").value(true))
            .andExpect(jsonPath("$.dimensions").value(768));
        api.perform(post("/api/ai/retry").contentType("application/json").content("{}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.paused").value(false));
    }

    @Test
    void duplicateProductReturnsConflict() throws Exception {
        api.perform(
            post("/api/products")
                .contentType("application/json")
                .content("{\"name\":\"Apple\",\"price\":1.20}")
        ).andExpect(status().isConflict());
    }

    @Test
    void manualSimilarityOmitsTheSource() throws Exception {
        var apple = products
            .findAll(gemini.selection().embeddingModel())
            .stream()
            .filter(p -> p.name().equals("Apple"))
            .findFirst()
            .orElseThrow();
        products.updateDescription(apple.id(), "Manual comparison");
        api.perform(get("/api/products/" + apple.id() + "/similar"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$[0].name").value("Banana"));
    }

    @Test
    void anUnknownProductCannotBeEdited() throws Exception {
        api.perform(put("/api/products/-1/price").param("price", "2.00")).andExpect(status().isNotFound());
        api.perform(delete("/api/products/-1")).andExpect(status().isNotFound());
    }
}
