import { api } from '@/lib/axios';
import type {
  ApiResponse, CompanyResponse, CreateCompanyRequest, RoleResponse,
} from '@/types';

export const companyApi = {
  create: async (body: CreateCompanyRequest) => {
    const res = await api.post<ApiResponse<CompanyResponse>>('/api/companies', body);
    return res.data.data;
  },
  getMyCompanies: async () => {
    const res = await api.get<ApiResponse<CompanyResponse[]>>('/api/companies');
    return res.data.data;
  },
  getById: async (id: string) => {
    const res = await api.get<ApiResponse<CompanyResponse>>(`/api/companies/${id}`);
    return res.data.data;
  },
  getMembers: async (id: string) => {
    const res = await api.get<ApiResponse<RoleResponse[]>>(`/api/companies/${id}/members`);
    return res.data.data;
  },
};
