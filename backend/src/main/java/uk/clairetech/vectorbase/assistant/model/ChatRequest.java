package uk.clairetech.vectorbase.assistant.model;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;

public record ChatRequest(@NotBlank @Size(max = 600) String text, @Size(max = 6) List<Turn> history, BigDecimal budget) {
    public ChatRequest {
        // List.copyOf rejects nulls; keep them so that service validation can report them.
        history = history == null ? null : Collections.unmodifiableList(new ArrayList<>(history));
    }
}
