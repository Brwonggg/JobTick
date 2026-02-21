import axios from 'axios';

const API_URL = 'http://localhost:8000/api/v1';

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Add token to requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Redirect to login on 401 (expired/invalid token)
// But NOT for auth endpoints (login/register) - let them show error messages
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const isAuthEndpoint = error.config?.url?.includes('/auth/');
    if (error.response?.status === 401 && !isAuthEndpoint) {
      localStorage.removeItem('access_token');
      localStorage.removeItem('token_type');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: async (data) => {
    const response = await api.post('/auth/register', data);
    return response.data;
  },

  login: async (email, password) => {
    const formData = new FormData();
    formData.append('username', email);
    formData.append('password', password);

    const response = await api.post('/auth/login', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  getCurrentUser: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

// Resume API
export const resumeAPI = {
  list: async () => {
    const response = await api.get('/resumes/');
    return response.data;
  },

  get: async (id) => {
    const response = await api.get(`/resumes/${id}`);
    return response.data;
  },

  upload: async (file, title = 'My Resume', isMaster = true) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('title', title);
    formData.append('is_master', isMaster);

    const response = await api.post('/resumes/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  tailor: async (resumeId, jobDescription, tailoringLevel = 'keyword', saveVersion = true) => {
    const response = await api.post('/resumes/tailor', {
      resume_id: resumeId,
      job_description: jobDescription,
      tailoring_level: tailoringLevel,
      save_version: saveVersion,
    });
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.patch(`/resumes/${id}`, data);
    return response.data;
  },

  export: async (resumeId, format = 'pdf') => {
    const response = await api.get(`/resumes/${resumeId}/export`, {
      params: { format },
      responseType: 'blob',
    });
    return response.data;
  },

  delete: async (id) => {
    await api.delete(`/resumes/${id}`);
  },

  score: async (resumeId, jobDescription, weights = null) => {
    const response = await api.post('/resumes/score', {
      resume_id: resumeId,
      job_description: jobDescription,
      ...(weights && { weights }),
    });
    return response.data;
  },

  createFromForm: async (education, experience, projects, skills, title = 'My Resume', personal_info = '') => {
    const response = await api.post('/resumes/create-from-form', {
      education,
      experience,
      projects,
      skills,
      title,
      personal_info,
    });
    return response.data;
  },

  editor: async (resumeId, jobDescription, mode = 'suggestions', numCandidates = 3) => {
    const response = await api.post('/resumes/editor', {
      resume_id: resumeId,
      job_description: jobDescription,
      mode,
      num_candidates: numCandidates,
    });
    return response.data;
  },
};

// Job API
export const jobAPI = {
  search: async (params = {}) => {
    const response = await api.get('/jobs/', { params });
    return response.data;
  },

  get: async (id) => {
    const response = await api.get(`/jobs/${id}`);
    return response.data;
  },

  // Bookmark management
  bookmark: async (jobId) => {
    const response = await api.post(`/jobs/${jobId}/bookmark`);
    return response.data;
  },

  unbookmark: async (jobId) => {
    const response = await api.delete(`/jobs/${jobId}/bookmark`);
    return response.data;
  },

  getBookmarked: async () => {
    const response = await api.get('/jobs/bookmarked');
    return response.data;
  },

  syncStatus: async () => {
    const response = await api.get('/jobs/sync-status');
    return response.data;
  },

  // Sync jobs from external APIs
  sync: async (query = 'software engineer', location = 'Singapore', country = 'sg') => {
    const response = await api.post('/jobs/sync', null, {
      params: { query, location, country }
    });
    return response.data;
  },

  // Get match score for a job based on user's resume
  getMatch: async (jobId) => {
    const response = await api.get(`/jobs/${jobId}/match`);
    return response.data;
  },

  // Get AI-generated company and role insights
  getInsights: async (jobId) => {
    const response = await api.get(`/jobs/${jobId}/insights`);
    return response.data;
  },

  // Force-regenerate AI descriptions for all jobs
  regenerateDescriptions: async (force = false) => {
    const response = await api.post('/jobs/regenerate-descriptions', null, {
      params: { force }
    });
    return response.data;
  },

  // Fetch company logo via DuckDuckGo backend search
  getCompanyLogo: async (company) => {
    const response = await api.get('/jobs/company-logo', { params: { company } });
    return response.data;
  },
};

// Application API
export const applicationAPI = {
  list: async () => {
    const response = await api.get('/applications/');
    return response.data;
  },

  create: async (data) => {
    const response = await api.post('/applications/', data);
    return response.data;
  },

  update: async (id, data) => {
    const response = await api.patch(`/applications/${id}`, data);
    return response.data;
  },

  delete: async (id) => {
    const response = await api.delete(`/applications/${id}`);
    return response.data;
  },

  needsFollowup: async () => {
    const response = await api.get('/applications/needs-followup');
    return response.data;
  },

  getByJobId: async (jobId) => {
    const applications = await applicationAPI.list();
    return applications.find(app => app.job_id === jobId && app.status !== 'saved') || null;
  },
};

// Outcome & Feedback API
export const outcomeAPI = {
  record: async (applicationId, outcome, resumeVersionId = null, scoreAtSubmission = null) => {
    const response = await api.post('/outcomes/', {
      application_id: applicationId,
      outcome,
      ...(resumeVersionId && { resume_version_id: resumeVersionId }),
      ...(scoreAtSubmission !== null && { score_at_submission: scoreAtSubmission }),
    });
    return response.data;
  },

  list: async () => {
    const response = await api.get('/outcomes/');
    return response.data;
  },

  recordFeedback: async (resumeId, suggestionSection, suggestionText, action, originalText = null) => {
    const response = await api.post('/outcomes/feedback', {
      resume_id: resumeId,
      suggestion_section: suggestionSection,
      suggestion_text: suggestionText,
      action,
      ...(originalText && { original_text: originalText }),
    });
    return response.data;
  },

  listFeedback: async () => {
    const response = await api.get('/outcomes/feedback');
    return response.data;
  },

  stats: async () => {
    const response = await api.get('/outcomes/stats');
    return response.data;
  },
};

export default api;
