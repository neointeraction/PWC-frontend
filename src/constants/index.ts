export const ROUTES = {
  LOGIN: '/kreate',
  RESET_PASSWORD: '/reset-password',
  RESET_PASSWORD_CONFIRM: '/reset-password-confirm',
  DASHBOARD: '/dashboard',
  UPCOMING_SESSIONS: '/upcoming-sessions',
  COUNSELOR_STUDENT_CHART: '/counselor/student-chart/:sessionId',
  STUDENT_CHART_BY_STUDENT: '/counselor/student-chart/student/:studentId',
  GENERATE_REPORT: '/counselor/report/:sessionId',
  STUDENT_PORTAL: '/student-portal',
  STUDENT_PROFILE_FORM: '/student-profile-form',
  PRE_COUNSELLING_FORM: '/pre-counseling-form',
  STUDENT_FEEDBACK_FORM: '/student-feedback-form',
  ASSESSMENT_FORM: '/assessment-form',
  BOOK_SESSIONS: '/book-sessions',
  PARENT_PRE_COUNSELLING_FORM: '/parent-pre-counselling-form',
  PARENT_FEEDBACK_FORM: '/parent-feedback-form',
  COUNSELING: '/counseling',
  STUDENTS: '/students',
  STUDENTS_UPLOAD: '/students/upload',
  STUDENTS_CREDENTIALS: '/students/credentials',
  SESSIONS: '/sessions',
  CAREER_LIBRARY: '/career-library',
  CAREER_DASHBOARD: '/career-dashboard',
  CAREER_PORTFOLIO: '/career-portfolio',
  CAREER_PENDING: '/career-library/pending',
  PROGRESS: '/progress',
  SETTINGS: '/settings',
  COUNSELOR_PORTAL: '/counselor-portal',
  TENANT_MANAGEMENT: '/tenant-management',
  INSTITUTIONS: '/institutions',
  PROJECTS: '/projects',
  PROJECT_DASHBOARD: '/projects/dashboard/:projectId',
  PROJECT_SESSIONS: '/projects/:projectId/sessions',
  PROJECT_STUDENTS: '/projects/:projectId/students',
  COUNSELORS: '/counselors',
  REPORTS: '/reports',
  FORGOT_PASSWORD: '/forgot-password',
  // Headless-only: the backend's report-PDF render navigates here with a report-pdf
  // token (?token=...) instead of a login. Renders just the print tree, no dashboard
  // chrome — see PrintReportOnlyPage.
  PRINT_REPORT: '/print/report',
  // Headless-only, same idea for the backend's "Download Chart" PDF — the staff member's
  // own access token arrives in the URL fragment (#token=...). See PrintChartOnlyPage.
  PRINT_CHART: '/print/chart',
} as const;

export const PLANS = [
  { value: 'basic', label: 'Basic' },
  { value: 'standard', label: 'Standard' },
  { value: 'enterprise', label: 'Enterprise' },
] as const;

export const INSTITUTION_STATUS = [
  { value: 'active', label: 'Active' },
  { value: 'trial', label: 'Trial' },
  { value: 'pending', label: 'Pending' },
  { value: 'suspended', label: 'Suspended' },
] as const;

export const CAREER_STATUS = [
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'pending', label: 'Pending' },
] as const;

export const CAREER_CATEGORIES = [
  'Technology',
  'Healthcare',
  'Finance',
  'Education',
  'Engineering',
  'Arts & Design',
  'Business',
  'Science',
  'Law',
  'Social Services',
] as const;

export const PAGE_SIZES = [10, 20, 50, 100] as const;
export const DEFAULT_PAGE_SIZE = 10;
