package uk.clairetech.vectorbase;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.scheduling.annotation.EnableScheduling;
import uk.clairetech.vectorbase.configuration.CatalogueProperties;

@EnableScheduling
@EnableConfigurationProperties(CatalogueProperties.class)
@SpringBootApplication
public class VectorBaseApplication {

    public static void main(String[] args) {
        SpringApplication.run(VectorBaseApplication.class, args);
    }
}
