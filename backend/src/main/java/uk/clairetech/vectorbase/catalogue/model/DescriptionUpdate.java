package uk.clairetech.vectorbase.catalogue.model;

import jakarta.validation.constraints.Size;
import uk.clairetech.vectorbase.shared.validation.InputValidation;

public record DescriptionUpdate(@Size(max = InputValidation.DESCRIPTION_LENGTH) String description) {}
