// User types
export interface User {
  id: string;
  email: string;
  user_type: 'teenager' | 'student' | 'graduate';
  subscription_tier: 'free' | 'premium';
  date_of_birth?: string;
  created_at?: string;
}

export interface RegisterData {
  email: string;
  password: string;
  date_of_birth: string;
  user_type: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
}

// Resume types
export interface Resume {
  id: string;
  user_id: string;
  title: string;
  is_master: boolean;
  raw_file_url?: string;
  parsed_data?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface CreateResumeData {
  title: string;
  is_master: boolean;
}

export interface TailorResumeData {
  resume_id: string;
  job_description: string;
  tailoring_level: 'keyword' | 'rewrite' | 'coaching';
  save_version: boolean;
}

// Job types
export interface Job {
  id: string;
  title: string;
  company: string;
  location?: string;
  description: string;
  requirements?: string;
  salary_range?: string;
  job_type: 'full_time' | 'part_time' | 'contract' | 'internship';
  match_score?: number;
  created_at?: string;
}

export interface JobSearchParams {
  query?: string;
  job_type?: string;
  location?: string;
  skip?: number;
  limit?: number;
}

// Application types
export interface Application {
  id: string;
  user_id: string;
  job_id: string;
  tailored_resume_id?: string;
  notes?: string;
  status: 'applied' | 'rejected' | 'interview' | 'offer';
  applied_at: string;
  follow_up_date?: string;
}

export interface CreateApplicationData {
  job_id: string;
  tailored_resume_id?: string;
  notes?: string;
}

// Storage adapter interface
export interface StorageAdapter {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}
