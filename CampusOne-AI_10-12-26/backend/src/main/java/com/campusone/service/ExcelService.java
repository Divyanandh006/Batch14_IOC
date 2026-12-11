package com.campusone.service;

import com.campusone.dto.CreateAccountRequest;
import com.campusone.dto.ExcelPreviewResult;
import com.campusone.dto.ExcelRowResult;
import com.campusone.entity.Department;
import com.campusone.entity.Role;
import com.campusone.repository.DepartmentRepository;
import com.campusone.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.apache.poi.hssf.usermodel.HSSFWorkbook;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.InputStream;
import java.util.*;

@Service
@RequiredArgsConstructor
public class ExcelService {

    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;
    private final EmailGenerationService emailGenerationService;

    public ExcelPreviewResult parseAndValidate(MultipartFile file) {
        List<CreateAccountRequest> parsed = new ArrayList<>();
        List<ExcelRowResult> results = new ArrayList<>();
        Set<String> emailsInFile = new HashSet<>();

        try (InputStream in = file.getInputStream();
             Workbook wb = file.getOriginalFilename() != null
                     && file.getOriginalFilename().toLowerCase().endsWith(".xls")
                     ? new HSSFWorkbook(in) : new XSSFWorkbook(in)) {

            Sheet sheet = wb.getSheetAt(0);
            Row header = sheet.getRow(0);
            if (header == null) {
                return ExcelPreviewResult.builder().totalRows(0).validRows(0).invalidRows(0)
                        .rows(List.of()).build();
            }
            Map<String, Integer> colIndex = new HashMap<>();
            for (Cell cell : header) {
                colIndex.put(normalizeHeader(cell.getStringCellValue()), cell.getColumnIndex());
            }

            for (int i = 1; i <= sheet.getLastRowNum(); i++) {
                Row row = sheet.getRow(i);
                if (row == null || isBlankRow(row)) continue;

                int rowNum = i + 1; // 1-based including header
                String name = cellStr(row, colIndex, "name", "studentname", "fullname", "student");
                String role = cellStr(row, colIndex, "role");
                String dept = cellStr(row, colIndex, "department", "dept", "departmentcode", "deptcode",
                        "departmentname", "deptname");
                String yearStr = cellStr(row, colIndex, "admissionyear", "year", "batch",
                        "batchyear", "joiningyear", "admissionyr");
                String initial = cellStr(row, colIndex, "initial", "initials");

                List<String> errors = new ArrayList<>();
                // Student bulk upload format has no Role column -> all rows are students.
                if (role == null || role.isBlank()) role = "STUDENT";
                Role parsedRole = null;
                if (role == null || role.isBlank()) {
                    errors.add("Role is required (STUDENT or STAFF)");
                } else {
                    try {
                        parsedRole = Role.valueOf(role.trim().toUpperCase());
                        if (parsedRole == Role.ADMIN) errors.add("ADMIN role is not allowed");
                    } catch (IllegalArgumentException e) {
                        errors.add("Invalid role: " + role);
                    }
                }
                if (name == null || name.isBlank()) errors.add("Name is required");
                if (dept == null || dept.isBlank()) errors.add("Department is required");

                Integer year = null;
                if (yearStr != null && !yearStr.isBlank()) {
                    try {
                        year = Integer.parseInt(yearStr.trim());
                    } catch (NumberFormatException e) {
                        errors.add("Admission year must be a number");
                    }
                }
                if (parsedRole == Role.STUDENT && year == null && errors.stream()
                        .noneMatch(e -> e.contains("Admission year"))) {
                    errors.add("Admission year is required for students");
                }

                Department deptEntity = dept == null ? null : resolveDepartment(dept);
                if (dept != null && !dept.isBlank() && deptEntity == null) {
                    errors.add("Unknown department: " + dept);
                } else if (deptEntity != null && !deptEntity.isActive()) {
                    errors.add("Department '" + deptEntity.getName() + "' is inactive");
                }

                String generatedEmail = null;
                if (errors.isEmpty() && deptEntity != null) {
                    try {
                        generatedEmail = emailGenerationService.generate(
                                name, parsedRole, deptEntity, initial, year);
                        if (!emailsInFile.add(generatedEmail.toLowerCase(Locale.ROOT))) {
                            errors.add("Duplicate row in file: " + generatedEmail);
                        } else if (userRepository.existsByEmail(generatedEmail)) {
                            errors.add("Account already exists: " + generatedEmail);
                        }
                    } catch (Exception e) {
                        errors.add(e.getMessage());
                    }
                }

                CreateAccountRequest req = new CreateAccountRequest();
                req.setName(name);
                req.setRole(role);
                req.setDepartmentCode(deptEntity != null ? deptEntity.getCode() : dept);
                req.setAdmissionYear(year);
                req.setInitial(initial);
                parsed.add(req);

                results.add(ExcelRowResult.builder()
                        .rowNumber(rowNum)
                        .valid(errors.isEmpty())
                        .name(name)
                        .role(role)
                        .departmentCode(deptEntity != null ? deptEntity.getCode() : dept)
                        .admissionYear(year)
                        .initial(initial)
                        .generatedEmail(generatedEmail)
                        .errors(errors)
                        .build());
            }
        } catch (Exception e) {
            throw new com.campusone.exception.ApiException(
                    org.springframework.http.HttpStatus.BAD_REQUEST,
                    "Could not read Excel file: " + e.getMessage());
        }

        long valid = results.stream().filter(ExcelRowResult::isValid).count();
        return ExcelPreviewResult.builder()
                .totalRows(results.size())
                .validRows((int) valid)
                .invalidRows(results.size() - (int) valid)
                .rows(results)
                .build();
    }

    private Department resolveDepartment(String input) {
        String v = input.trim();
        return departmentRepository.findByCodeIgnoreCase(v)
                .or(() -> departmentRepository.findAll().stream()
                        .filter(d -> d.getName().equalsIgnoreCase(v)
                                || d.getName().toLowerCase(Locale.ROOT).contains(v.toLowerCase(Locale.ROOT))
                                || v.toLowerCase(Locale.ROOT).contains(d.getCode().toLowerCase(Locale.ROOT)))
                        .findFirst())
                .orElse(null);
    }

    private String cellStr(Row row, Map<String, Integer> cols, String... names) {
        for (String n : names) {
            Integer idx = cols.get(n);
            if (idx != null) {
                Cell cell = row.getCell(idx);
                if (cell != null) {
                    String v = cellToString(cell);
                    if (v != null && !v.isBlank()) return v.trim();
                }
            }
        }
        return null;
    }

    private String cellToString(Cell cell) {
        return switch (cell.getCellType()) {
            case STRING -> cell.getStringCellValue();
            case NUMERIC -> {
                double d = cell.getNumericCellValue();
                yield d == Math.floor(d) ? String.valueOf((long) d) : String.valueOf(d);
            }
            case BOOLEAN -> String.valueOf(cell.getBooleanCellValue());
            default -> "";
        };
    }

    private boolean isBlankRow(Row row) {
        for (Cell c : row) {
            if (cellToString(c) != null && !cellToString(c).isBlank()) return false;
        }
        return true;
    }

    private String normalizeHeader(String s) {
        return s == null ? "" : s.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
    }
}
