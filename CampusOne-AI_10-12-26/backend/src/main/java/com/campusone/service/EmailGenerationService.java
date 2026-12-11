package com.campusone.service;

import com.campusone.entity.Department;
import com.campusone.entity.Role;
import com.campusone.exception.ApiException;
import org.springframework.stereotype.Service;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Generates login usernames (emails) for student and staff accounts.
 *
 * Student: firstname.initial.year.departmentcode@sece.ac.in
 *   e.g. kanimozhi.r2024aiml@sece.ac.in
 * Staff:   firstname+remainingname+departmentcode@sece.ac.in
 *   e.g. gowrisankeraiml@sece.ac.in
 */
@Service
public class EmailGenerationService {

    public static final String DOMAIN = "sece.ac.in";
    private static final Pattern NON_ALNUM = Pattern.compile("[^a-z0-9]");

    /**
     * Generate the login email for a user.
     *
     * @param fullName        full name as entered by admin
     * @param role            STUDENT or STAFF
     * @param department      department entity (code is used)
     * @param initial         optional explicit initial (students); if null, derived from last name token
     * @param admissionYear   required for students
     */
    public String generate(String fullName, Role role, Department department,
                           String initial, Integer admissionYear) {
        if (fullName == null || fullName.isBlank()) {
            throw ApiException.badRequest("Name is required");
        }
        if (department == null || department.getCode() == null) {
            throw ApiException.badRequest("A valid department is required");
        }

        List<String> parts = new java.util.ArrayList<>(Arrays.stream(fullName.trim().toLowerCase(Locale.ROOT).split("\\s+"))
                .filter(p -> !p.isBlank())
                .toList());
        if (parts.isEmpty()) {
            throw ApiException.badRequest("Name is required");
        }

        // A leading single-letter token (e.g. "V." or "V") is an initial, not a first name.
        String leadingInitial = null;
        if (parts.size() > 1 && parts.get(0).replace(".", "").length() == 1) {
            leadingInitial = parts.remove(0).replace(".", "");
        }

        String firstName = normalize(parts.get(0));
        String deptCode = normalize(department.getCode());

        String localPart;
        if (role == Role.STUDENT) {
            if (admissionYear == null) {
                throw ApiException.badRequest("Admission year is required for student accounts");
            }
            String init = (initial != null && !initial.isBlank())
                    ? normalize(initial)
                    : (leadingInitial != null ? leadingInitial
                    : (parts.size() > 1 ? normalize(String.valueOf(parts.get(parts.size() - 1).charAt(0))) : ""));
            // firstname.initial.year.department e.g. kanimozhi.r2024aiml
            localPart = firstName + "." + init + admissionYear + deptCode;
        } else {
            // staff: concatenate all name tokens, no separators
            // e.g. gowrisankeraiml
            StringBuilder sb = new StringBuilder(firstName);
            for (int i = 1; i < parts.size(); i++) {
                sb.append(normalize(parts.get(i)));
            }
            localPart = sb + deptCode;
        }

        localPart = localPart.replaceAll("[^a-z0-9.]", "").replaceAll("\\.+", ".");
        if (localPart.startsWith(".")) localPart = localPart.substring(1);
        if (localPart.endsWith(".")) localPart = localPart.substring(0, localPart.length() - 1);
        if (localPart.isBlank()) {
            throw ApiException.badRequest("Could not generate a valid email from the provided name");
        }
        return localPart + "@" + DOMAIN;
    }

    private String normalize(String s) {
        return s == null ? "" : s.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
    }
}
