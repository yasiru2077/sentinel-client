import { api } from '@/lib/axios';
import type {
  ApiResponse, ProjectResponse, CreateProjectRequest,
  ProjectMemberResponse, AddProjectMemberRequest,
} from '@/types';

export const projectApi = {
  create: async (companyId: string, body: CreateProjectRequest) => {
    const res = await api.post<ApiResponse<ProjectResponse>>(
      `/api/companies/${companyId}/projects`, body
    );
    return res.data.data;
  },
  getByCompany: async (companyId: string) => {
    const res = await api.get<ApiResponse<ProjectResponse[]>>(
      `/api/companies/${companyId}/projects`
    );
    return res.data.data;
  },
  getById: async (id: string) => {
    const res = await api.get<ApiResponse<ProjectResponse>>(`/api/projects/${id}`);
    return res.data.data;
  },
};

export const projectMemberApi = {
  add: async (projectId: string, body: AddProjectMemberRequest) => {
    const res = await api.post<ApiResponse<ProjectMemberResponse>>(
      `/api/projects/${projectId}/members`, body
    );
    return res.data.data;
  },
  list: async (projectId: string) => {
    const res = await api.get<ApiResponse<ProjectMemberResponse[]>>(
      `/api/projects/${projectId}/members`
    );
    return res.data.data;
  },
  remove: async (projectId: string, userId: string) => {
    await api.delete(`/api/projects/${projectId}/members/${userId}`);
  },
};
