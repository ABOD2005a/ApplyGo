import axios from 'axios'
import { getSession } from 'next-auth/react'
import { JobApplication, Reminder, DashboardStats } from './types'

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000'

const apiClient = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
})

apiClient.interceptors.request.use(async (config) => {
  try {
    const session = await getSession()
    const email = session?.user?.email
    const token = (session as any)?.accessToken || (session as any)?.token

    config.headers = config.headers ?? {}

    if (email) {
      ;(config.headers as any)['X-User-Email'] = email
      ;(config.headers as any)['x-user-email'] = email
    }

    if (token) {
      ;(config.headers as any).Authorization = `Bearer ${token}`
    }
  } catch (e) {
    console.warn('Could not get session', e)
  }

  return config
})

export const applicationsApi = {
  getAll: (params?: { status?: string; search?: string }) =>
    apiClient.get<JobApplication[]>('/api/applications', { params }),
  getById: (id: string) =>
    apiClient.get<JobApplication>(`/api/applications/${id}`),
  create: (data: Partial<JobApplication>) =>
    apiClient.post<JobApplication>('/api/applications', data),
  update: (id: string, data: Partial<JobApplication>) =>
    apiClient.put<JobApplication>(`/api/applications/${id}`, data),
  delete: (id: string) =>
    apiClient.delete(`/api/applications/${id}`),
  updateStatus: (id: string, status: string) =>
    apiClient.patch<JobApplication>(`/api/applications/${id}/status`, { status }),
  uploadCV: (id: string, file: File) => {
    const formData = new FormData()
    formData.append('file', file)
    return apiClient.post<{ url: string }>(`/api/files/upload/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    })
  },
}

export const remindersApi = {
  getAll: () => apiClient.get<Reminder[]>('/api/reminders'),
  create: (data: Partial<Reminder>) => apiClient.post<Reminder>('/api/reminders', data),
  delete: (id: string) => apiClient.delete(`/api/reminders/${id}`),
}

export const statsApi = {
  getDashboard: () => apiClient.get<DashboardStats>('/api/stats'),
}

export default apiClient