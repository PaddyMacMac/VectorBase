package uk.clairetech.vectorbase.assistant.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import uk.clairetech.vectorbase.assistant.model.Answer;
import uk.clairetech.vectorbase.assistant.model.ChatRequest;
import uk.clairetech.vectorbase.assistant.service.AssistantService;

@RestController
@RequestMapping("/api/ai")
@RequiredArgsConstructor
public class AssistantController {
    private final AssistantService assistant;

    @PostMapping(value = "/chat", consumes = "application/json")
    public Answer chat(@Valid @RequestBody ChatRequest request) {
        return assistant.chat(request);
    }
}
