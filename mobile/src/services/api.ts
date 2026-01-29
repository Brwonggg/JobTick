import {
  createApiClient,
  createAuthAPI,
  createResumeAPI,
  createJobAPI,
  createApplicationAPI
} from '../../shared';
import { mobileStorage } from './storage';

// Create API client with mobile storage (AsyncStorage)
const api = createApiClient(mobileStorage);

// Export API modules (same interface as before)
export const authAPI = createAuthAPI(api);
export const resumeAPI = createResumeAPI(api);
export const jobAPI = createJobAPI(api);
export const applicationAPI = createApplicationAPI(api);

export default api;
