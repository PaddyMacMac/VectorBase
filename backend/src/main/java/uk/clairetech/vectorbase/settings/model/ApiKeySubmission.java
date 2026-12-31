package uk.clairetech.vectorbase.settings.model;

public record ApiKeySubmission(String key, boolean save) {
    @Override
    public String toString() {
        return "ApiKeySubmission[redacted]";
    }
}
