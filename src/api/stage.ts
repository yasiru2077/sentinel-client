import { api } from '@/lib/axios';
import type {
  ApiResponse, StageResponse, CreateStageRequest,
  UpdateStageRequest, ReorderStageRequest,
} from '@/types';

export const stageApi = {
  create: async (projectId: string, body: CreateStageRequest) => {
    const res = await api.post<ApiResponse<StageResponse>>(
      `/api/projects/${projectId}/stages`, body
    );
    return res.data.data;
  },
  list: async (projectId: string) => {
    const res = await api.get<ApiResponse<StageResponse[]>>(
      `/api/projects/${projectId}/stages`
    );
    return res.data.data;
  },
  rename: async (projectId: string, stageId: string, body: UpdateStageRequest) => {
    const res = await api.put<ApiResponse<StageResponse>>(
      `/api/projects/${projectId}/stages/${stageId}`, body
    );
    return res.data.data;
  },
  reorder: async (projectId: string, stageId: string, body: ReorderStageRequest) => {
    const res = await api.put<ApiResponse<StageResponse>>(
      `/api/projects/${projectId}/stages/${stageId}/reorder`, body
    );
    return res.data.data;
  },
  delete: async (projectId: string, stageId: string) => {
    await api.delete(`/api/projects/${projectId}/stages/${stageId}`);
  },
};
