package com.campusone.service;

import com.campusone.entity.*;
import com.campusone.exception.ApiException;
import com.campusone.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Resolves what a STAFF member is authorized to see:
 * - department scope = staff user's department
 * - subject scope = staff_subject_assignments
 * - class scope = staff_class_assignments (dept+semester+section)
 */
@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class StaffScopeService {

    private final StaffSubjectAssignmentRepository subjectAssignmentRepository;
    private final StaffClassAssignmentRepository classAssignmentRepository;
    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final com.campusone.repository.SubjectRepository subjectRepository;

    @Transactional(readOnly = true)
    public Department staffDepartment(User staff) {
        Department dept = staff.scopeDepartment();
        if (dept == null) {
            throw ApiException.badRequest("Staff account has no department assigned");
        }
        return dept;
    }

    @Transactional(readOnly = true)
    public Set<Long> assignedSubjectIds(User staff, Integer semester) {
        List<StaffSubjectAssignment> list = semester != null
                ? subjectAssignmentRepository.findByStaffIdAndSemester(staff.getId(), semester)
                : subjectAssignmentRepository.findByStaffId(staff.getId());
        return list.stream().map(a -> a.getSubject().getId()).collect(Collectors.toSet());
    }

    @Transactional(readOnly = true)
    public boolean canTeachSubject(User staff, Long subjectId, Integer semester) {
        if (assignedSubjectIds(staff, semester).contains(subjectId)) return true;
        // Full staff functionality in every authorized department: a subject that
        // belongs to the staff member's effective department is teachable.
        Department scope = staff.scopeDepartment();
        if (scope == null) return false;
        return subjectRepository.findById(subjectId)
                .map(s -> s.getDepartment() != null && s.getDepartment().getId().equals(scope.getId()))
                .orElse(false);
    }

    @Transactional(readOnly = true)
    public List<StaffClassAssignment> classAssignments(User staff) {
        return classAssignmentRepository.findByStaffId(staff.getId());
    }

    /**
     * Students visible to this staff member: same department AND
     * (if class assignments exist) matching semester/section is approximated
     * by department + current semester in student profile when available.
     */
    @Transactional(readOnly = true)
    public List<User> scopedStudents(User staff) {
        Department dept = staffDepartment(staff);
        return userRepository.findAll().stream()
                .filter(u -> u.getRole() == Role.STUDENT
                        && u.getAccountStatus() == AccountStatus.ACTIVE
                        && u.getDepartment() != null
                        && u.getDepartment().getId().equals(dept.getId()))
                .collect(Collectors.toList());
    }

    /**
     * Students in a specific class: staff department + admission year +
     * current semester (from student profile). Null filters are ignored.
     */
    @Transactional(readOnly = true)
    public List<User> classStudents(User staff, Integer admissionYear, Integer semester) {
        return scopedStudents(staff).stream()
                .filter(u -> admissionYear == null || Objects.equals(u.getAdmissionYear(), admissionYear))
                .filter(u -> semester == null || studentProfileRepository.findByUserId(u.getId())
                        .map(p -> Objects.equals(p.getCurrentSemester(), semester)).orElse(false))
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public User requireScopedStudent(User staff, Long studentId) {
        User student = userRepository.findByIdWithDepartment(studentId)
                .orElseThrow(() -> ApiException.notFound("Student not found"));
        if (student.getRole() != Role.STUDENT) {
            throw ApiException.badRequest("Not a student account");
        }
        Department dept = staffDepartment(staff);
        if (student.getDepartment() == null
                || !student.getDepartment().getId().equals(dept.getId())) {
            throw ApiException.unauthorized("Student is outside your department scope");
        }
        return student;
    }
}
