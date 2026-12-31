package uk.clairetech.vectorbase.settings.controller;

import uk.clairetech.vectorbase.settings.exception.ForbiddenRequestException;

/** Rejects key submissions that did not come from this computer's own application. */
final class LocalRequestGuard {
    private LocalRequestGuard() {}

    static void requireLocal(String host, String origin) {
        var foreignOrigin = origin != null && !origin.equalsIgnoreCase("http://" + host);
        var foreignHost = !host.matches("(127\\.0\\.0\\.1|localhost)(:\\d+)?");
        if (foreignOrigin || foreignHost) {
            throw new ForbiddenRequestException("Keys can only be submitted from this computer.");
        }
    }
}
