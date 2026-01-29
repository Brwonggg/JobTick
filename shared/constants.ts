// API Configuration
export const API_BASE_URL = 'http://localhost:8000/api/v1';

// Colors (shared palette)
export const COLORS = {
  primary: '#1E40AF',
  secondary: '#0D9488',
  background: '#F3F4F6',
  surface: '#FFFFFF',
  error: '#DC2626',
  success: '#16A34A',
  warning: '#D97706',
  text: {
    primary: '#111827',
    secondary: '#6B7280',
    disabled: '#9CA3AF',
  },
};

// Spacing
export const SPACING = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

// User types
export const USER_TYPES = [
  { value: 'teenager', label: 'Teenager (14-17)' },
  { value: 'student', label: 'Student (18-24)' },
  { value: 'graduate', label: 'Graduate (25+)' },
];

// Tailoring levels
export const TAILORING_LEVELS = [
  { value: 'keyword', label: 'Keyword Optimization', description: 'Add relevant keywords' },
  { value: 'rewrite', label: 'Full Rewrite', description: 'Complete resume restructure' },
  { value: 'coaching', label: 'Interview Coaching', description: 'Tips and suggestions' },
];

// Application statuses
export const APPLICATION_STATUSES = [
  { value: 'applied', label: 'Applied', color: COLORS.primary },
  { value: 'interview', label: 'Interview', color: COLORS.warning },
  { value: 'offer', label: 'Offer', color: COLORS.success },
  { value: 'rejected', label: 'Rejected', color: COLORS.error },
];
