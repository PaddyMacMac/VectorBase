package uk.clairetech.vectorbase.settings.model;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import uk.clairetech.vectorbase.ai.model.ModelSelection;

public record ModelUpdate(@NotNull @Valid ModelSelection selection, boolean confirmReindex) {}
