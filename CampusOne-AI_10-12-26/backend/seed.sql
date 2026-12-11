-- CampusOne AI seed data for Student/Staff dashboards (test data)
USE campusone_ai;

-- Subjects
INSERT INTO subjects (code, name, department_id, semester, active) VALUES
('CS301','Database Management Systems',1,5,1),
('CS302','Operating Systems',1,5,1),
('AIML301','Machine Learning',2,5,1),
('AIML302','Deep Learning',2,5,1),
('EC301','Signals and Systems',4,3,1)
ON DUPLICATE KEY UPDATE name=name;

-- Staff subject assignments: staff 4 & 7 (AIML dept) -> AIML subjects sem5; staff 6 (ECE) -> EC301 sem3
INSERT INTO staff_subject_assignments (staff_id, subject_id, semester, section) VALUES
(4,3,5,'A'),(4,4,5,'A'),(7,3,5,'A'),(6,5,3,'A')
ON DUPLICATE KEY UPDATE semester=semester;

-- Staff class assignments
INSERT INTO staff_class_assignments (staff_id, department_id, semester, section) VALUES
(4,2,5,'A'),(7,2,5,'A'),(6,4,3,'A')
ON DUPLICATE KEY UPDATE semester=semester;

-- Student profiles (current semester)
INSERT INTO student_profiles (user_id, phone, current_semester, primary_domain, secondary_domain, third_domain,
  leetcode_username, leetcode_url, leetcode_rank, leetcode_solved, leetcode_verified,
  skillrack_username, skillrack_url, skillrack_stats, updated_at)
VALUES
(3,'+919876543210',5,'Full Stack Development','Data Science','Cloud Computing','priya_cse','https://leetcode.com/u/priya_cse','985','312',1,'priya_sr','https://www.skillrack.com/profile/priya_sr','450+ problems',NOW()),
(8,'+919812345678',5,'Artificial Intelligence & Machine Learning','Data Analytics','Python Development','anuja_aiml','https://leetcode.com/u/anuja_aiml','1420','187',0,'anuja_sr','https://www.skillrack.com/profile/anuja_sr','280+ problems',NOW()),
(2,'+919823456789',5,'Data Science','Machine Learning','Full Stack Development','kanim_dl','https://leetcode.com/u/kanim_dl','760','240',1,NULL,NULL,NULL,NOW()),
(5,'+919834567890',3,'Java Development','Embedded Systems','Cloud Computing',NULL,NULL,NULL,NULL,0,NULL,NULL,NULL,NOW())
ON DUPLICATE KEY UPDATE current_semester=current_semester;

-- Skills
INSERT INTO student_skills (student_id, skill) VALUES
(3,'Java'),(3,'Spring Boot'),(3,'React'),(3,'MySQL'),(3,'Python'),
(8,'Python'),(8,'TensorFlow'),(8,'PyTorch'),(8,'SQL'),(8,'NLP'),
(2,'Python'),(2,'Pandas'),(2,'SQL'),(2,'Tableau')
ON DUPLICATE KEY UPDATE skill=skill;

-- Attendance for student 3 (CSE) - subject 1 & 2, recent dates
INSERT INTO attendance (student_id, subject_id, session_date, period, status, semester, academic_year, created_at, updated_at) VALUES
(3,1,'2026-11-10','P1','PRESENT',5,'2025-2026',NOW(),NOW()),
(3,1,'2026-11-11','P1','PRESENT',5,'2025-2026',NOW(),NOW()),
(3,1,'2026-11-12','P1','ABSENT',5,'2025-2026',NOW(),NOW()),
(3,1,'2026-11-13','P1','PRESENT',5,'2025-2026',NOW(),NOW()),
(3,2,'2026-11-10','P3','PRESENT',5,'2025-2026',NOW(),NOW()),
(3,2,'2026-11-11','P3','LATE',5,'2025-2026',NOW(),NOW()),
(3,2,'2026-11-12','P3','PRESENT',5,'2025-2026',NOW(),NOW()),
(8,3,'2026-11-10','P1','PRESENT',5,'2025-2026',NOW(),NOW()),
(8,3,'2026-11-11','P1','PRESENT',5,'2025-2026',NOW(),NOW()),
(8,3,'2026-11-12','P1','ABSENT',5,'2025-2026',NOW(),NOW()),
(8,4,'2026-11-10','P3','PRESENT',5,'2025-2026',NOW(),NOW()),
(8,4,'2026-11-11','P3','ABSENT',5,'2025-2026',NOW(),NOW())
ON DUPLICATE KEY UPDATE status=status;

-- Internal marks
INSERT INTO internal_marks (student_id, subject_id, semester, assessment, marks, max_marks, updated_by, updated_at, created_at) VALUES
(3,1,5,'Internal 1',42,50,NULL,NOW(),NOW()),
(3,1,5,'Internal 2',38,50,NULL,NOW(),NOW()),
(3,2,5,'Internal 1',30,50,NULL,NOW(),NOW()),
(3,2,5,'Internal 2',28,50,NULL,NOW(),NOW()),
(8,3,5,'Internal 1',47,50,NULL,NOW(),NOW()),
(8,3,5,'Internal 2',44,50,NULL,NOW(),NOW()),
(8,4,5,'Internal 1',35,50,NULL,NOW(),NOW()),
(8,4,5,'Internal 2',32,50,NULL,NOW(),NOW()),
(2,3,5,'Internal 1',40,50,NULL,NOW(),NOW()),
(2,3,5,'Internal 2',41,50,NULL,NOW(),NOW())
ON DUPLICATE KEY UPDATE marks=marks;

-- Semester marks
INSERT INTO semester_marks (student_id, subject_id, semester, marks, max_marks, updated_by, updated_at, created_at) VALUES
(3,1,5,185,100,NULL,NOW(),NOW()),
(3,2,5,38,100,NULL,NOW(),NOW()),
(8,3,5,210,100,NULL,NOW(),NOW()),
(8,4,5,41,100,NULL,NOW(),NOW()),
(2,3,5,192,100,NULL,NOW(),NOW())
ON DUPLICATE KEY UPDATE marks=marks;

-- Arrears (student 3 failed CS302 sem exam)
INSERT INTO arrears (student_id, subject_id, semester, status, created_at) VALUES
(3,2,5,'ACTIVE',NOW())
ON DUPLICATE KEY UPDATE status=status;

-- Timetable CSE sem5
INSERT INTO timetable_entries (department_id, semester, section, day_of_week, start_time, end_time, subject_id, faculty_id, classroom) VALUES
(1,5,'A','MON','09:00','10:00',1,4,'LH1'),
(1,5,'A','MON','10:00','11:00',2,6,'LH2'),
(1,5,'A','TUE','09:00','10:00',2,6,'LH2'),
(1,5,'A','WED','11:00','12:00',1,4,'LH1'),
(2,5,'A','MON','09:00','10:00',3,4,''),
(2,5,'A','TUE','10:00','11:00',4,7,'')
ON DUPLICATE KEY UPDATE start_time=start_time;

-- Announcements
INSERT INTO announcements (title, description, department_id, target_semester, priority, published_by, published_at, created_at) VALUES
('Mid-semester examinations schedule','Mid-semester examinations for all departments begin next Monday. Check your department notice board for subject-wise schedules.',NULL,NULL,'HIGH',1,NOW(),NOW()),
('CSE Department Workshop','A hands-on workshop on Generative AI tools will be conducted for CSE students in the main auditorium.',1,5,'MEDIUM',1,NOW(),NOW()),
('Hackathon "CodeStorm 2026" registrations open','Inter-college hackathon registrations are now open. Teams of 4 can register through the department office.',NULL,5,'HIGH',1,NOW(),NOW())
ON DUPLICATE KEY UPDATE title=title;

-- Events
INSERT INTO events (title, description, department_id, event_date, venue, created_by, created_at) VALUES
('Tech Talk: LLMs in Industry',NULL,2,'2026-12-10 14:00:00','Seminar Hall','1',NOW()),
('Inter-Department Football Tournament',NULL,NULL,'2026-12-15 09:00:00','','1',NOW());

-- Hackathon achievement for student 8
INSERT INTO hackathon_achievements (student_id, name, year, project_title, achievement_type, created_at) VALUES
(8,'Smart India Hackathon',2025,'AI-based Crop Disease Detection','WINNER',NOW())
ON DUPLICATE KEY UPDATE name=name;
