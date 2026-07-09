import { api } from '@/lib/axios';
import type {
  ApiResponse, JoinRequestResponse,
  CreateJoinRequestRequest, ApproveJoinRequestRequest,
} from '@/types';

export const joinRequestApi = {
  create: async (body: CreateJoinRequestRequest) => {
    const res = await api.post<ApiResponse<JoinRequestResponse>>('/api/join-requests', body);
    return res.data.data;
  },
  getPending: async (companyId: string) => {
    const res = await api.get<ApiResponse<JoinRequestResponse[]>>(
      `/api/companies/${companyId}/join-requests`
    );
    return res.data.data;
  },
  approve: async (id: string, body: ApproveJoinRequestRequest) => {
    const res = await api.put<ApiResponse<JoinRequestResponse>>(
      `/api/join-requests/${id}/approve`, body
    );
    return res.data.data;
  },
  reject: async (id: string) => {
    const res = await api.put<ApiResponse<JoinRequestResponse>>(
      `/api/join-requests/${id}/reject`
    );
    return res.data.data;
  },
};
