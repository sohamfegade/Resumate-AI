import { apiClient } from './api';

export async function runJobMatch(payload) {
  const { data } = await apiClient.post('/match', payload, { timeout: 60000 });
  return data.data.matchReport;
}

export async function getMatchHistory(limit = 25) {
  const { data } = await apiClient.get('/match/history', { params: { limit } });
  return data.data.reports;
}

export async function getMatchReport(matchId) {
  const { data } = await apiClient.get(`/match/${matchId}`);
  return data.data.matchReport;
}

export async function deleteMatchReport(matchId) {
  const { data } = await apiClient.delete(`/match/${matchId}`);
  return data.data;
}

export async function generateResumeImprovement(resumeId, payload = {}) {
  const { data } = await apiClient.post(`/improve/${resumeId}`, payload, { timeout: 60000 });
  return data.data.improvement;
}

export async function getLatestImprovement(resumeId = '') {
  const { data } = await apiClient.get('/improve/latest', {
    params: resumeId ? { resumeId } : {},
  });
  return data.data.improvement;
}

export async function applyImprovement(improvementId, sections = ['all']) {
  const { data } = await apiClient.post(`/improve/${improvementId}/apply`, { sections });
  return data.data;
}
