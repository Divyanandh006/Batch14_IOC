package com.campusone.controller;

import com.campusone.entity.*;
import com.campusone.repository.*;
import com.campusone.service.*;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

/**
 * HOD portal — every endpoint derives the department from the authenticated
 * HOD account. The frontend can never choose a different department.
 */
@RestController
@RequestMapping("/api/hod")
@RequiredArgsConstructor
@PreAuthorize("hasRole('HOD')")
public class HodController {

    private final CurrentUserService currentUserService;
    private final DepartmentAccessService departmentAccessService;
    private final DepartmentRepository departmentRepository;
    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final StaffDepartmentAccessRepository accessRepository;
    private final AnnouncementRepository announcementRepository;
    private final StaffProfileRepository staffProfileRepository;

    private User hod() { return currentUserService.requireRole(Role.HOD); }

    /** Department overview for the HOD dashboard. */
    @GetMapping("/overview")
    public ResponseEntity<Map<String, Object>> overview() {
        User h = hod();
        Department dept = departmentAccessService.hodDepartment(h);
        List<User> deptStaff = userRepository.findByRoleAndDepartmentIdOrderByName(Role.STAFF, dept.getId());
        List<User> deptStudents = userRepository.findAll().stream()
                .filter(u -> u.getRole() == Role.STUDENT && u.getAccountStatus() == AccountStatus.ACTIVE
                        && u.getDepartment() != null && u.getDepartment().getId().equals(dept.getId()))
                .collect(Collectors.toList());
        long withAccess = deptStaff.size(); // home dept = always full access
        long crossDeptGrants = accessRepository.findByDepartmentIdAndStatus(dept.getId(), StaffDepartmentAccess.Status.ACTIVE).size();

        Map<String, Object> m = new LinkedHashMap<>();
        m.put("hodName", h.getName());
        m.put("hodEmail", h.getEmail());
        m.put("departmentId", dept.getId());
        m.put("departmentCode", dept.getCode());
        m.put("departmentName", dept.getName());
        m.put("totalStudents", deptStudents.size());
        m.put("totalStaff", deptStaff.size());
        m.put("staffWithAccess", withAccess);
        m.put("staffWithoutAccess", 0);
        m.put("crossDepartmentGrants", crossDeptGrants);
        m.put("announcements", announcementRepository.findAllByOrderByPublishedAtDesc().stream()
                .filter(a -> a.getDepartment() == null || a.getDepartment().getId().equals(dept.getId()))
                .limit(5)
                .map(a -> {
                    Map<String, Object> r = new LinkedHashMap<String, Object>();
                    r.put("id", a.getId());
                    r.put("title", a.getTitle());
                    r.put("priority", a.getPriority() != null ? a.getPriority().name() : null);
                    r.put("publishedAt", a.getPublishedAt());
                    return r;
                }).collect(Collectors.toList()));
        return ResponseEntity.ok(m);
    }

    /** Staff in my department (home access). */
    @GetMapping("/staff")
    public ResponseEntity<List<Map<String, Object>>> staff() {
        User h = hod();
        Department dept = departmentAccessService.hodDepartment(h);
        return ResponseEntity.ok(departmentAccessService.staffAccessList(h));
    }

    /** Staff from other departments I can grant access to (with current status). */
    @GetMapping("/staff/candidates")
    public ResponseEntity<List<Map<String, Object>>> candidates(
            @RequestParam(required = false) String search) {
        return ResponseEntity.ok(departmentAccessService.grantableStaff(hod(), search));
    }

    /** Access grant/revoke records for my department (incl. revoked history). */
    @GetMapping("/access-records")
    public ResponseEntity<List<Map<String, Object>>> accessRecords() {
        return ResponseEntity.ok(departmentAccessService.grantedStaffList(hod()));
    }

    /** Grant department access to a staff member. Body: {"staffId": n}. */
    @PostMapping("/staff/{staffId}/grant")
    public ResponseEntity<Map<String, Object>> grant(@PathVariable Long staffId,
                                                     @RequestBody(required = false) Map<String, Long> body) {
        StaffDepartmentAccess a = departmentAccessService.grant(hod(), staffId,
                body != null ? body.get("departmentId") : null);
        return ResponseEntity.ok(Map.of(
                "staffId", a.getStaff().getId(),
                "department", a.getDepartment().getCode(),
                "status", a.getStatus().name()));
    }

    /** Revoke department access. Body optional: {"departmentId": n}. */
    @PostMapping("/staff/{staffId}/revoke")
    public ResponseEntity<Void> revoke(@PathVariable Long staffId,
                                       @RequestBody(required = false) Map<String, Long> body) {
        departmentAccessService.revoke(hod(), staffId,
                body != null ? body.get("departmentId") : null);
        return ResponseEntity.noContent().build();
    }

    /** My profile summary (name, dept, staff count). */
    @GetMapping("/profile")
    public ResponseEntity<Map<String, Object>> profile() {
        User h = hod();
        Department dept = departmentAccessService.hodDepartment(h);
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("name", h.getName());
        m.put("email", h.getEmail());
        m.put("departmentCode", dept.getCode());
        m.put("departmentName", dept.getName());
        return ResponseEntity.ok(m);
    }
}
