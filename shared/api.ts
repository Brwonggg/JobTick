import axios, { AxiosInstance } from 'axios';
import {
  StorageAdapter,
  RegisterData,
  LoginResponse,
  User,
  Resume,
  CreateResumeData,
  TailorResumeData,
  Job,
  JobSearchParams,
  Application,
  CreateApplicationData
} from './types';
import { API_BASE_URL } from './constants';

// Create API client with storage adapter
export function createApiClient(storage: StorageAdapter): AxiosInstance {
  const api = axios.create({
    baseURL: API_BASE_URL,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  // Add token to requests
  api.interceptors.request.use(
    async (config) => {
      const token = await storage.getItem('access_token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
      return config;
    },
    (error) => Promise.reject(error)
  );

  return api;
}

// Auth API factory
export function createAuthAPI(api: AxiosInstance) {
  return {
    register: async (data: RegisterData): Promise<User> => {
      const response = await api.post('/auth/register', data);
      return response.data;
    },

    login: async (email: string, password: string): Promise<LoginResponse> => {
      const formData = new FormData();
      formData.append('username', email);
      formData.append('password', password);

      const response = await api.post('/auth/login', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    },

    getCurrentUser: async (): Promise<User> => {
      const response = await api.get('/auth/me');
      return response.data;
    },
  };
}

// Resume API factory
export function createResumeAPI(api: AxiosInstance) {
  return {
    list: async (): Promise<Resume[]> => {
      const response = await api.get('/resumes/');
      return response.data;
    },

    get: async (id: string): Promise<Resume> => {
      const response = await api.get(`/resumes/${id}`);
      return response.data;
    },

    create: async (data: CreateResumeData): Promise<Resume> => {
      const response = await api.post('/resumes/', data);
      return response.data;
    },

    upload: async (file: File, title = 'My Resume', isMaster = true): Promise<Resume> => {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', title);
      formData.append('is_master', String(isMaster));

      const response = await api.post('/resumes/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data;
    },

    tailor: async (data: TailorResumeData): Promise<Resume> => {
      const response = await api.post('/resumes/tailor', {
        resume_id: data.resume_id,
        job_description: data.job_description,
        tailoring_level: data.tailoring_level,
        save_version: data.save_version,
      });
      return response.data;
    },

    export: async (resumeId: string, format = 'pdf'): Promise<Blob> => {
      const response = await api.get(`/resumes/${resumeId}/export`, {
        params: { format },
        responseType: 'blob',
      });
      return response.data;
    },

    update: async (id: string, data: Partial<Resume>): Promise<Resume> => {
      const response = await api.patch(`/resumes/${id}`, data);
      return response.data;
    },

    delete: async (id: string): Promise<void> => {
      await api.delete(`/resumes/${id}`);
    },
  };
}

// Job API factory
export function createJobAPI(api: AxiosInstance) {
  return {
    search: async (params: JobSearchParams = {}): Promise<Job[]> => {
      const response = await api.get('/jobs/', { params });
      return response.data;
    },

    get: async (id: string): Promise<Job> => {
      const response = await api.get(`/jobs/${id}`);
      return response.data;
    },
  };
}

// Application API factory
export function createApplicationAPI(api: AxiosInstance) {
  return {
    list: async (): Promise<Application[]> => {
      const response = await api.get('/applications/');
      return response.data;
    },

    create: async (data: CreateApplicationData): Promise<Application> => {
      const response = await api.post('/applications/', data);
      return response.data;
    },

    update: async (id: string, data: Partial<Application>): Promise<Application> => {
      const response = await api.patch(`/applications/${id}`, data);
      return response.data;
    },
  };
}
