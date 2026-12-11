package com.campusone.service;

import com.campusone.dto.*;
import com.campusone.entity.*;
import com.campusone.exception.ApiException;
import com.campusone.repository.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Transactional(readOnly = true)
@RequiredArgsConstructor
public class ContentService {

    private final AnnouncementRepository announcementRepository;
    private final StudyMaterialRepository materialRepository;
    private final CampusEventRepository eventRepository;
    private final DepartmentRepository departmentRepository;
    private final SubjectRepository subjectRepository;
    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;

    // ---------- ANNOUNCEMENTS ----------

    public List<AnnouncementDto> visibleAnnouncements(User viewer, Integer semester) {
        Long deptId = viewer.scopeDepartment() != null ? viewer.scopeDepartment().getId() : null;
        // college-wide announcements have department_id null -> include them via deptId null match too
        return announcementRepository.findAllByOrderByPublishedAtDesc().stream()
                .filter(a -> a.getDepartment() == null
                        || (deptId != null && a.getDepartment().getId().equals(deptId)))
                .filter(a -> a.getTargetSemester() == null || semester == null
                        || a.getTargetSemester().equals(semester))
                .map(this::toAnnouncementDto).collect(Collectors.toList());
    }

    public List<AnnouncementDto> allAnnouncements() {
        return announcementRepository.findAllByOrderByPublishedAtDesc().stream()
                .map(this::toAnnouncementDto).collect(Collectors.toList());
    }

    @Transactional
    public AnnouncementDto publishAnnouncement(User author, AnnouncementRequest req) {
        Department dept = null;
        if (req.getDepartmentId() != null) {
            dept = departmentRepository.findById(req.getDepartmentId())
                    .orElseThrow(() -> ApiException.notFound("Department not found"));
            // staff/HOD may only publish within own department
            if ((author.getRole() == Role.STAFF || author.getRole() == Role.HOD)
                    && (author.scopeDepartment() == null
                        || !author.scopeDepartment().getId().equals(dept.getId()))) {
                throw ApiException.unauthorized("Cannot publish outside your department");
            }
        } else if (author.getRole() == Role.STAFF || author.getRole() == Role.HOD) {
            // staff/HOD default to own department
            dept = author.scopeDepartment();
        }
        Announcement a = Announcement.builder()
                .title(req.getTitle())
                .description(req.getDescription())
                .department(dept)
                .targetSemester(req.getTargetSemester())
                .priority(Announcement.Priority.valueOf(req.getPriority()))
                .attachmentPath(req.getAttachmentPath())
                .attachmentName(req.getAttachmentName())
                .publishedBy(author)
                .publishedAt(java.time.Instant.now())
                .build();
        return toAnnouncementDto(announcementRepository.save(a));
    }

    /**
     * Delete an announcement. Admin: any. HOD: own announcements or any in
     * their home department. STAFF: own announcements only.
     */
    @Transactional
    public void deleteAnnouncement(User actor, Long id) {
        Announcement a = announcementRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Announcement not found"));
        boolean allowed = actor.getRole() == Role.ADMIN
                || (a.getPublishedBy() != null && a.getPublishedBy().getId().equals(actor.getId()))
                || (actor.getRole() == Role.HOD && actor.scopeDepartment() != null
                    && a.getDepartment() != null
                    && a.getDepartment().getId().equals(actor.scopeDepartment().getId()));
        if (!allowed) {
            throw ApiException.unauthorized("You cannot delete this announcement");
        }
        announcementRepository.delete(a);
    }

    // ---------- STUDY MATERIALS ----------

    public List<StudyMaterialDto> visibleMaterials(User viewer, Integer semester) {
        Long deptId = viewer.scopeDepartment() != null ? viewer.scopeDepartment().getId() : null;
        if (deptId == null) return List.of();
        return materialRepository.findVisible(deptId, semester).stream()
                .map(m -> toMaterialDto(m, viewer.getId())).collect(Collectors.toList());
    }

    public List<StudyMaterialDto> staffMaterials(User staff) {
        return materialRepository.findByUploadedByIdOrderByCreatedAtDesc(staff.getId()).stream()
                .map(m -> toMaterialDto(m, staff.getId())).collect(Collectors.toList());
    }

    @Transactional
    public StudyMaterialDto uploadMaterial(User staff, String title, String description,
                                           Long departmentId, Integer semester, Long subjectId,
                                           MultipartFile file) {
        Department dept = departmentRepository.findById(departmentId)
                .orElseThrow(() -> ApiException.notFound("Department not found"));
        if ((staff.getRole() == Role.STAFF || staff.getRole() == Role.HOD)
                && (staff.scopeDepartment() == null
                    || !staff.scopeDepartment().getId().equals(dept.getId()))) {
            throw ApiException.unauthorized("Cannot upload materials for another department");
        }
        Subject subject = null;
        if (subjectId != null) {
            subject = subjectRepository.findById(subjectId)
                    .orElseThrow(() -> ApiException.notFound("Subject not found"));
        }
        String path = fileStorageService.save(file, "materials/" + staff.getId());
        StudyMaterial m = StudyMaterial.builder()
                .title(title).description(description)
                .department(dept).semester(semester).subject(subject)
                .filePath(path).fileName(file.getOriginalFilename())
                .fileSize(file.getSize())
                .fileType(file.getContentType())
                .uploadedBy(staff).active(true).build();
        return toMaterialDto(materialRepository.save(m), staff.getId());
    }

    @Transactional
    public void deleteMaterial(User staff, Long id) {
        StudyMaterial m = materialRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Material not found"));
        if ((staff.getRole() == Role.STAFF || staff.getRole() == Role.HOD)
                && !m.getUploadedBy().getId().equals(staff.getId())) {
            throw ApiException.unauthorized("You can only delete your own materials");
        }
        fileStorageService.delete(m.getFilePath());
        materialRepository.delete(m);
    }

    public String materialPath(User requester, Long id) {
        StudyMaterial m = materialRepository.findById(id)
                .orElseThrow(() -> ApiException.notFound("Material not found"));
        // students: must be same department; staff: own dept or own upload
        Long reqDept = requester.scopeDepartment() != null ? requester.scopeDepartment().getId() : null;
        boolean ownDept = reqDept != null && m.getDepartment().getId().equals(reqDept);
        boolean ownUpload = m.getUploadedBy().getId().equals(requester.getId());
        if (!ownDept && !ownUpload) {
            throw ApiException.unauthorized("Material not accessible");
        }
        return m.getFilePath();
    }

    // ---------- EVENTS ----------

    public List<CampusEventDto> upcomingEvents(User viewer) {
        Long deptId = viewer.scopeDepartment() != null ? viewer.scopeDepartment().getId() : null;
        return eventRepository.findUpcoming(deptId, LocalDateTime.now().minusDays(1)).stream()
                .map(this::toEventDto).collect(Collectors.toList());
    }

    public List<CampusEventDto> allUpcoming() {
        return eventRepository.findUpcoming(null, LocalDateTime.now().minusDays(1)).stream()
                .filter(e -> true)
                .map(this::toEventDto).collect(Collectors.toList());
    }

    @Transactional
    public CampusEventDto createEvent(User admin, CampusEventRequest req) {
        Department dept = null;
        if (req.getDepartmentId() != null) {
            dept = departmentRepository.findById(req.getDepartmentId())
                    .orElseThrow(() -> ApiException.notFound("Department not found"));
        }
        CampusEvent e = CampusEvent.builder()
                .title(req.getTitle()).description(req.getDescription())
                .department(dept).eventDate(req.getEventDate()).venue(req.getVenue())
                .createdBy(admin).build();
        return toEventDto(eventRepository.save(e));
    }

    // ---------- mappers ----------

    private AnnouncementDto toAnnouncementDto(Announcement a) {
        return AnnouncementDto.builder()
                .id(a.getId()).title(a.getTitle()).description(a.getDescription())
                .departmentId(a.getDepartment() != null ? a.getDepartment().getId() : null)
                .departmentName(a.getDepartment() != null ? a.getDepartment().getName() : "All Departments")
                .targetSemester(a.getTargetSemester()).priority(a.getPriority().name())
                .attachmentName(a.getAttachmentName())
                .publishedByName(a.getPublishedBy() != null ? a.getPublishedBy().getName() : null)
                .publishedById(a.getPublishedBy() != null ? a.getPublishedBy().getId() : null)
                .publishedByRole(a.getPublishedBy() != null ? a.getPublishedBy().getRole().name() : null)
                .publishedAt(a.getPublishedAt())
                .build();
    }

    private StudyMaterialDto toMaterialDto(StudyMaterial m, Long requesterId) {
        return StudyMaterialDto.builder()
                .id(m.getId()).title(m.getTitle()).description(m.getDescription())
                .departmentId(m.getDepartment().getId()).departmentName(m.getDepartment().getName())
                .semester(m.getSemester())
                .subjectId(m.getSubject() != null ? m.getSubject().getId() : null)
                .subjectCode(m.getSubject() != null ? m.getSubject().getCode() : null)
                .subjectName(m.getSubject() != null ? m.getSubject().getName() : null)
                .fileName(m.getFileName()).fileType(m.getFileType()).fileSize(m.getFileSize())
                .uploadedByName(m.getUploadedBy().getName())
                .createdAt(m.getCreatedAt())
                .ownUpload(m.getUploadedBy().getId().equals(requesterId))
                .build();
    }

    private CampusEventDto toEventDto(CampusEvent e) {
        return CampusEventDto.builder()
                .id(e.getId()).title(e.getTitle()).description(e.getDescription())
                .departmentName(e.getDepartment() != null ? e.getDepartment().getName() : "All Departments")
                .eventDate(e.getEventDate()).venue(e.getVenue()).createdAt(e.getCreatedAt())
                .build();
    }
}
