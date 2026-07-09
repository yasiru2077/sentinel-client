import { api } from '@/lib/axios';
import type { ApiResponse, TaskResponse, TaskRequest } from '@/types';

export const taskApi = {
  create: async (projectId: string, body: TaskRequest) => {
    const res = await api.post<ApiResponse<TaskResponse>>(
      `/api/projects/${projectId}/tasks`, body
    );
    return res.data.data;
  },
  getAll: async (projectId: string) => {
    const res = await api.get<ApiResponse<TaskResponse[]>>(
      `/api/projects/${projectId}/tasks`
    );
    return res.data.data;
  },
  getById: async (projectId: string, id: string) => {
    const res = await api.get<ApiResponse<TaskResponse>>(
      `/api/projects/${projectId}/tasks/${id}`
    );
    return res.data.data;
  },
  update: async (projectId: string, id: string, body: TaskRequest) => {
    const res = await api.put<ApiResponse<TaskResponse>>(
      `/api/projects/${projectId}/tasks/${id}`, body
    );
    return res.data.data;
  },
  delete: async (projectId: string, id: string) => {
    await api.delete(`/api/projects/${projectId}/tasks/${id}`);
  },
};
