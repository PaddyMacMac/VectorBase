package uk.clairetech.vectorbase.ai.exception;

/** Deliberately carries no cause: provider errors can contain sensitive request metadata. */
public final class AiUnavailableException extends RuntimeException {}
