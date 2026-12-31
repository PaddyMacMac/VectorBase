package uk.clairetech.vectorbase.configuration;

import lombok.Builder;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties("catalogue")
@Builder
public record CatalogueProperties(String key, String chatModel, String embeddingModel, String keyMode) {
    @Override
    public String toString() {
        return "CatalogueProperties[key=redacted]";
    }
}
