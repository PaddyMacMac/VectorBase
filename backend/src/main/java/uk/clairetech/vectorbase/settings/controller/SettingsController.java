package uk.clairetech.vectorbase.settings.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import uk.clairetech.vectorbase.ai.model.ModelCatalogue;
import uk.clairetech.vectorbase.ai.model.ModelProbe;
import uk.clairetech.vectorbase.ai.model.ModelSelection;
import uk.clairetech.vectorbase.settings.model.ApiKeySubmission;
import uk.clairetech.vectorbase.settings.model.DatabaseCheck;
import uk.clairetech.vectorbase.settings.model.ModelUpdate;
import uk.clairetech.vectorbase.settings.model.RefreshRequest;
import uk.clairetech.vectorbase.settings.model.SettingsState;
import uk.clairetech.vectorbase.settings.service.DatabaseCheckService;
import uk.clairetech.vectorbase.settings.service.SettingsService;

@RestController
@RequestMapping("/api/ai/settings")
@RequiredArgsConstructor
public class SettingsController {
    private final SettingsService settings;
    private final DatabaseCheckService databaseChecks;

    @PostMapping(value = "/key", consumes = "application/json")
    public ModelCatalogue submitKey(
            @RequestBody ApiKeySubmission request,
            @RequestHeader("Host") String host,
            @RequestHeader(value = "Origin", required = false) String origin) {
        LocalRequestGuard.requireLocal(host, origin);
        return settings.submitKey(request.key(), request.save());
    }

    @GetMapping
    public SettingsState state() {
        return settings.state();
    }

    @GetMapping("/database")
    public DatabaseCheck database() {
        return databaseChecks.check();
    }

    @PostMapping(value = "/test", consumes = "application/json")
    public ModelProbe test(@Valid @RequestBody ModelSelection selection) {
        return settings.test(selection);
    }

    @PutMapping(consumes = "application/json")
    public SettingsState update(@Valid @RequestBody ModelUpdate request) {
        return settings.update(request);
    }

    @PostMapping(value = "/regenerate", consumes = "application/json")
    public SettingsState regenerate(@RequestBody RefreshRequest request) {
        return settings.regenerate(request);
    }
}
