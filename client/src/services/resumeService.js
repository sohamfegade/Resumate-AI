import { apiClient } from './api';

export async function uploadResumeFile({ file, title, targetRole, onUploadProgress }) {
  const formData = new FormData();
  formData.append('resume', file);
  if (title) formData.append('title', title);
  if (targetRole) formData.append('targetRole', targetRole);

  const { data } = await apiClient.post('/resumes/upload', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    timeout: 30000,
    onUploadProgress: (progressEvent) => {
      if (onUploadProgress && progressEvent.total) {
        const percent = Math.round((progressEvent.loaded * 100) / progressEvent.total);
        onUploadProgress(percent);
      }
    },
  });

  return data.data.resume;
}

export async function createBuilderResume(payload) {
  const { data } = await apiClient.post('/resumes', payload);
  return data.data.resume;
}

export async function updateBuilderResume(resumeId, payload) {
  const { data } = await apiClient.put(`/resumes/${resumeId}`, payload);
  return data.data.resume;
}

export async function listResumes(params = {}) {
  const { data } = await apiClient.get('/resumes', { params });
  return data.data.resumes;
}

export async function getResumeById(resumeId) {
  const { data } = await apiClient.get(`/resumes/${resumeId}`);
  return data.data;
}

export async function deleteResumeById(resumeId) {
  const { data } = await apiClient.delete(`/resumes/${resumeId}`);
  return data.data;
}

export async function runResumeAnalysis(resumeId) {
  const { data } = await apiClient.post(`/analysis/${resumeId}`, {}, { timeout: 60000 });
  return data.data;
}

export async function getAnalysisReport(id) {
  const { data } = await apiClient.get(`/analysis/${id}`);
  return data.data;
}

export async function listRecentAnalyses(limit = 5) {
  const { data } = await apiClient.get('/analysis', { params: { limit } });
  return data.data.analyses;
}
