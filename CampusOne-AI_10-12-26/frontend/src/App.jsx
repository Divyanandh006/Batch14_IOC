import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext.jsx'
import Home from './pages/Home/Home.jsx'
import Login from './pages/Login/Login.jsx'
import AdminLayout from './layouts/AdminLayout.jsx'
import Dashboard from './pages/Admin/Dashboard.jsx'
import UsersPage from './pages/Admin/UsersPage.jsx'
import Departments from './pages/Admin/Departments.jsx'
import AccountCreation from './pages/Admin/AccountCreation.jsx'
import CollegeReport from './pages/Admin/CollegeReport.jsx'
import Assistant from './pages/Admin/Assistant.jsx'
import History from './pages/Admin/History.jsx'
import Logs from './pages/Admin/Logs.jsx'
import Settings from './pages/Admin/Settings.jsx'
import RoleLayout from './layouts/RoleLayout.jsx'

// Student pages
import StudentDashboard from './pages/Student/StudentDashboard.jsx'
import StudentAttendance from './pages/Student/Attendance.jsx'
import StudentMarks from './pages/Student/Marks.jsx'
import StudentAnnouncements from './pages/Student/Announcements.jsx'
import StudentMaterials from './pages/Student/Materials.jsx'
import StudentProfile from './pages/Student/Profile.jsx'
import StudentAssistant from './pages/Student/Assistant.jsx'
import StudentTimetable from './pages/Student/Timetable.jsx'
import StudentEvents from './pages/Student/Events.jsx'

// Staff pages
import StaffDashboard from './pages/Staff/StaffDashboard.jsx'
import StaffStudents from './pages/Staff/Students.jsx'
import StaffAttendance from './pages/Staff/Attendance.jsx'
import StaffMarks from './pages/Staff/Marks.jsx'
import StaffMaterials from './pages/Staff/Materials.jsx'
import StaffAnnouncements from './pages/Staff/Announcements.jsx'
import StaffAssistant from './pages/Staff/Assistant.jsx'
import StaffPlacement from './pages/Staff/Placement.jsx'
import StaffAnalytics from './pages/Staff/Analytics.jsx'
import StaffTimetable from './pages/Staff/Timetable.jsx'

// HOD pages
import HodDashboard from './pages/Hod/HodDashboard.jsx'
import HodStaffAccess from './pages/Hod/StaffAccess.jsx'
import ChangePassword from './pages/ChangePassword.jsx'

const STUDENT_SECTIONS = [
  {
    label: 'Academics',
    items: [
      { to: '/student/dashboard', label: 'Dashboard', icon: '🏠', end: true },
      { to: '/student/attendance', label: 'My Attendance', icon: '📅' },
      { to: '/student/marks', label: 'My Marks', icon: '📝' },
      { to: '/student/timetable', label: 'Timetable', icon: '🗓️' },
    ],
  },
  {
    label: 'Campus',
    items: [
      { to: '/student/announcements', label: 'Announcements', icon: '📢' },
      { to: '/student/materials', label: 'Study Materials', icon: '📚' },
      { to: '/student/events', label: 'Events', icon: '🎉' },
    ],
  },
  {
    label: 'Me',
    items: [
      { to: '/student/profile', label: 'My Profile', icon: '👤' },
      { to: '/student/assistant', label: 'AI Assistant', icon: '🤖' },
    ],
  },
]

const STAFF_SECTIONS = [
  {
    label: 'Academics',
    items: [
      { to: '/staff/dashboard', label: 'Dashboard', icon: '🏠', end: true },
      { to: '/staff/students', label: 'Students', icon: '🎓' },
      { to: '/staff/attendance', label: 'Attendance', icon: '📅' },
      { to: '/staff/marks', label: 'Marks', icon: '📝' },
      { to: '/staff/timetable', label: 'Timetable', icon: '🗓️' },
    ],
  },
  {
    label: 'Content',
    items: [
      { to: '/staff/materials', label: 'Study Materials', icon: '📚' },
      { to: '/staff/announcements', label: 'Announcements', icon: '📢' },
    ],
  },
  {
    label: 'Insights',
    items: [
      { to: '/staff/placement', label: 'Placement', icon: '💼' },
      { to: '/staff/analytics', label: 'Analytics', icon: '📊' },
      { to: '/staff/assistant', label: 'AI Assistant', icon: '🤖' },
    ],
  },
]

// HOD portal = full staff feature set (reused components) + Staff Access Management
const HOD_SECTIONS = [
  {
    label: 'Academics',
    items: [
      { to: '/hod/dashboard', label: 'Dashboard', icon: '🏠', end: true },
      { to: '/hod/students', label: 'Students', icon: '🎓' },
      { to: '/hod/attendance', label: 'Attendance', icon: '📋' },
      { to: '/hod/marks', label: 'Marks', icon: '📝' },
      { to: '/hod/timetable', label: 'Timetable', icon: '🗓️' },
    ],
  },
  {
    label: 'Content',
    items: [
      { to: '/hod/materials', label: 'Study Materials', icon: '📚' },
      { to: '/hod/announcements', label: 'Announcements', icon: '📢' },
    ],
  },
  {
    label: 'Insights',
    items: [
      { to: '/hod/placement', label: 'Placement', icon: '💼' },
      { to: '/hod/analytics', label: 'Analytics', icon: '📊' },
      { to: '/hod/assistant', label: 'AI Assistant', icon: '🤖' },
    ],
  },
  {
    label: 'HOD Management',
    items: [
      { to: '/hod/staff-access', label: 'Staff Access', icon: '🔑' },
    ],
  },
]

function RequireAuth({ children, role }) {
  const { isAuthenticated, user } = useAuth()
  if (!isAuthenticated) return <Navigate to="/login" replace />
  if (role && user?.role !== role) {
    // redirect to the correct dashboard for the actual role
    if (user?.role === 'ADMIN') return <Navigate to="/admin/dashboard" replace />
    if (user?.role === 'STUDENT') return <Navigate to="/student/dashboard" replace />
    if (user?.role === 'STAFF') return <Navigate to="/staff/dashboard" replace />
    if (user?.role === 'HOD') return <Navigate to="/hod/dashboard" replace />
    return <Navigate to="/" replace />
  }
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/change-password" element={<RequireAuth><ChangePassword /></RequireAuth>} />

      {/* Student portal */}
      <Route
        path="/student"
        element={<RequireAuth role="STUDENT"><RoleLayout title="Student Portal" sections={STUDENT_SECTIONS} homePath="/" /></RequireAuth>}
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<StudentDashboard />} />
        <Route path="attendance" element={<StudentAttendance />} />
        <Route path="marks" element={<StudentMarks />} />
        <Route path="announcements" element={<StudentAnnouncements />} />
        <Route path="materials" element={<StudentMaterials />} />
        <Route path="timetable" element={<StudentTimetable />} />
        <Route path="events" element={<StudentEvents />} />
        <Route path="profile" element={<StudentProfile />} />
        <Route path="assistant" element={<StudentAssistant />} />
      </Route>

      {/* Staff portal */}
      <Route
        path="/staff"
        element={<RequireAuth role="STAFF"><RoleLayout title="Staff Portal" sections={STAFF_SECTIONS} homePath="/" /></RequireAuth>}
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<StaffDashboard />} />
        <Route path="students" element={<StaffStudents />} />
        <Route path="attendance" element={<StaffAttendance />} />
        <Route path="marks" element={<StaffMarks />} />
        <Route path="materials" element={<StaffMaterials />} />
        <Route path="announcements" element={<StaffAnnouncements />} />
        <Route path="assistant" element={<StaffAssistant />} />
        <Route path="placement" element={<StaffPlacement />} />
        <Route path="analytics" element={<StaffAnalytics />} />
        <Route path="timetable" element={<StaffTimetable />} />
      </Route>

      {/* HOD portal */}
      <Route
        path="/hod"
        element={<RequireAuth role="HOD"><RoleLayout title="HOD Portal" sections={HOD_SECTIONS} homePath="/" /></RequireAuth>}
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<HodDashboard />} />
        <Route path="students" element={<StaffStudents />} />
        <Route path="attendance" element={<StaffAttendance />} />
        <Route path="marks" element={<StaffMarks />} />
        <Route path="timetable" element={<StaffTimetable />} />
        <Route path="materials" element={<StaffMaterials />} />
        <Route path="announcements" element={<StaffAnnouncements />} />
        <Route path="placement" element={<StaffPlacement />} />
        <Route path="analytics" element={<StaffAnalytics />} />
        <Route path="assistant" element={<StaffAssistant />} />
        <Route path="staff-access" element={<HodStaffAccess />} />
      </Route>

      {/* Admin portal */}
      <Route
        path="/admin"
        element={<RequireAuth role="ADMIN"><AdminLayout /></RequireAuth>}
      >
        <Route index element={<Navigate to="dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="users" element={<UsersPage role={null} title="All Users" />} />
        <Route path="students" element={<UsersPage role="STUDENT" title="Students" />} />
        <Route path="staff" element={<UsersPage role="STAFF" title="Staff" />} />
        <Route path="departments" element={<Departments />} />
        <Route path="account-creation" element={<AccountCreation />} />
        <Route path="college-report" element={<CollegeReport />} />
        <Route path="assistant" element={<Assistant />} />
        <Route path="ai-generator" element={<Navigate to="/admin/account-creation" replace />} />
        <Route path="excel-upload" element={<Navigate to="/admin/account-creation" replace />} />
        <Route path="history" element={<History />} />
        <Route path="logs" element={<Logs />} />
        <Route path="settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
