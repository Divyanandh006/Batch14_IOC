package com.campusone.service;

import com.campusone.dto.ParsedAccount;
import com.campusone.entity.Department;
import com.campusone.entity.Role;
import com.campusone.repository.DepartmentRepository;
import com.campusone.repository.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Slf4j
@Service
public class AiService {

    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;
    private final EmailGenerationService emailGenerationService;
    private final ObjectMapper objectMapper = new ObjectMapper();

    private final boolean geminiEnabled;
    private final String geminiApiKey;
    private final String geminiModel;
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(10)).build();

    public AiService(DepartmentRepository departmentRepository,
                     UserRepository userRepository,
                     EmailGenerationService emailGenerationService,
                     @Value("${app.gemini.enabled:false}") boolean geminiEnabled,
                     @Value("${app.gemini.api-key:}") String geminiApiKey,
                     @Value("${app.gemini.model:gemini-2.0-flash}") String geminiModel) {
        this.departmentRepository = departmentRepository;
        this.userRepository = userRepository;
        this.emailGenerationService = emailGenerationService;
        this.geminiEnabled = geminiEnabled;
        this.geminiApiKey = geminiApiKey;
        this.geminiModel = geminiModel;
    }

    /**
     * Parse a natural-language admin command into structured account fields.
     * Uses Gemini when configured; otherwise a deterministic rule-based parser.
     * Never creates accounts — only extracts and validates fields.
     */
    public ParsedAccount parseCommand(String command) {
        Map<String, Object> fields = geminiEnabled && geminiApiKey != null && !geminiApiKey.isBlank()
                ? parseWithGemini(command)
                : parseWithRules(command);

        return buildParsed(fields, command);
    }

    private Map<String, Object> parseWithGemini(String command) {
        try {
            String prompt = """
                    Extract account creation details from this admin command for a college campus system.
                    Command: "%s"
                    Return ONLY a JSON object with keys: name (string), role ("STUDENT", "STAFF" or "HOD"),
                    department (string, department name or code), admissionYear (integer or null),
                    initial (string or null). No other text.
                    """.formatted(command.replace("\"", "'"));

            String body = objectMapper.writeValueAsString(Map.of(
                    "contents", List.of(Map.of("parts", List.of(Map.of("text", prompt))))));

            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create("https://generativelanguage.googleapis.com/v1beta/models/"
                            + geminiModel + ":generateContent?key=" + geminiApiKey))
                    .header("Content-Type", "application/json")
                    .timeout(Duration.ofSeconds(20))
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            JsonNode root = objectMapper.readTree(response.body());
            String text = root.path("candidates").path(0).path("content").path("parts").path(0)
                    .path("text").asText("");
            text = text.replaceAll("^```(json)?|```$", "").trim();
            return objectMapper.readValue(text, Map.class);
        } catch (Exception e) {
            log.warn("Gemini parse failed, falling back to rules: {}", e.getMessage());
            return parseWithRules(command);
        }
    }

    private Map<String, Object> parseWithRules(String command) {
        Map<String, Object> fields = new HashMap<>();
        String lower = command.toLowerCase(Locale.ROOT);

        // role
        if (lower.contains("hod") || lower.contains("head of department")) {
            fields.put("role", "HOD");
        } else if (lower.contains("staff") || lower.contains("faculty") || lower.contains("teacher")) {
            fields.put("role", "STAFF");
        } else if (lower.contains("student")) {
            fields.put("role", "STUDENT");
        }

        // admission year
        Matcher ym = Pattern.compile("\\b(19|20)\\d{2}\\b").matcher(command);
        if (ym.find()) fields.put("admissionYear", Integer.parseInt(ym.group()));

        // name: text between "for"/"create ... for" and keywords like department/year
        Matcher nameMatcher = Pattern.compile(
                "(?:for|named?)\\s+([A-Za-z][A-Za-z\\s.]*?)(?=\\s+(?:in|of|department|dept|admission|year|batch|initial|with|,|\\.|$))",
                Pattern.CASE_INSENSITIVE).matcher(command);
        if (nameMatcher.find()) {
            fields.put("name", nameMatcher.group(1).trim());
        } else {
            // fallback: strip leading verbs
            String cleaned = command
                    .replaceAll("(?i)^(please\\s+)?(create|add|make|register|new)\\s+(a\\s+)?(student|staff)?\\s*(account)?\\s*(for)?", "")
                    .replaceAll("(?i)\\s+(account|in|department|dept|admission|year|batch).*$", "")
                    .trim();
            if (!cleaned.isBlank()) fields.put("name", cleaned);
        }

        // department: match against known departments
        for (Department d : departmentRepository.findAll()) {
            String code = d.getCode().toLowerCase(Locale.ROOT);
            String name = d.getName().toLowerCase(Locale.ROOT);
            if (lower.contains(code) || (name.length() > 2 && lower.contains(name))) {
                fields.put("department", d.getCode());
                break;
            }
        }
        // "in X department" fallback
        if (!fields.containsKey("department")) {
            Matcher dm = Pattern.compile("(?:in|department|dept)\\s+([A-Za-z]+)",
                    Pattern.CASE_INSENSITIVE).matcher(command);
            if (dm.find()) fields.put("department", dm.group(1));
        }

        // initial: "initial X" or "X." pattern
        Matcher im = Pattern.compile("initial\\s+([A-Za-z])", Pattern.CASE_INSENSITIVE).matcher(command);
        if (im.find()) fields.put("initial", im.group(1).toUpperCase());

        return fields;
    }

    private ParsedAccount buildParsed(Map<String, Object> fields, String originalCommand) {
        ParsedAccount parsed = new ParsedAccount();
        String rawName = asString(fields.get("name"));
        if (rawName != null) {
            rawName = rawName.replaceAll("[,.;:]+$", "").trim();
        }
        parsed.setName(rawName);
        parsed.setRole(asString(fields.get("role")));
        parsed.setInitial(asString(fields.get("initial")));

        Object yearObj = fields.get("admissionYear");
        if (yearObj instanceof Number n) parsed.setAdmissionYear(n.intValue());
        else if (yearObj instanceof String s && !s.isBlank()) {
            try { parsed.setAdmissionYear(Integer.parseInt(s.trim())); } catch (Exception ignored) {}
        }

        List<String> missing = new ArrayList<>();
        List<String> warnings = new ArrayList<>();

        if (parsed.getName() == null || parsed.getName().isBlank()) {
            missing.add("name");
        }
        if (parsed.getRole() == null) {
            missing.add("role (student or staff)");
        } else {
            try {
                Role.valueOf(parsed.getRole().toUpperCase());
            } catch (Exception e) {
                missing.add("valid role");
            }
        }

        Department dept = null;
        String deptInput = asString(fields.get("department"));
        if (deptInput != null) {
            dept = departmentRepository.findByCodeIgnoreCase(deptInput.trim()).orElse(null);
            if (dept == null) {
                // try matching by name
                String di = deptInput.toLowerCase(Locale.ROOT);
                dept = departmentRepository.findAll().stream()
                        .filter(d -> d.getName().toLowerCase(Locale.ROOT).contains(di)
                                || di.contains(d.getName().toLowerCase(Locale.ROOT))
                                || d.getCode().toLowerCase(Locale.ROOT).equals(di))
                        .findFirst().orElse(null);
            }
            if (dept == null) {
                missing.add("valid department (got: " + deptInput + ")");
            }
        } else {
            missing.add("department");
        }

        Role role = null;
        try { role = Role.valueOf(String.valueOf(parsed.getRole()).toUpperCase()); } catch (Exception ignored) {}

        if ("STUDENT".equalsIgnoreCase(parsed.getRole()) && parsed.getAdmissionYear() == null) {
            missing.add("admission year");
        }

        // try generating preview email if we have enough info
        String generatedEmail = null;
        if (dept != null && role != null && role != Role.ADMIN
                && parsed.getName() != null && !parsed.getName().isBlank()
                && (role != Role.STUDENT || parsed.getAdmissionYear() != null)) {
            try {
                generatedEmail = emailGenerationService.generate(
                        parsed.getName(), role, dept, parsed.getInitial(), parsed.getAdmissionYear());
                if (userRepository.existsByEmail(generatedEmail)) {
                    warnings.add("Email " + generatedEmail + " already exists — account creation will fail unless name/details differ");
                }
            } catch (Exception e) {
                warnings.add(e.getMessage());
            }
        }
        parsed.setDepartmentCode(dept != null ? dept.getCode() : deptInput);
        parsed.setDepartmentName(dept != null ? dept.getName() : null);
        parsed.setGeneratedEmail(generatedEmail);
        parsed.setMissingFields(missing);
        parsed.setWarnings(warnings);
        parsed.setValid(missing.isEmpty());
        return parsed;
    }

    private String asString(Object o) {
        return o == null ? null : String.valueOf(o).trim();
    }
}
