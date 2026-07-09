import { api } from '@/lib/axios';
import type {
  ApiResponse, LoginRequest, LoginResponse,
  RegisterRequest, RegisterResponse,
} from '@/types';

export const authApi = {
  login: async (body: LoginRequest) => {
    const res = await api.post<ApiResponse<LoginResponse>>('/api/auth/login', body);
    return res.data.data;
  },
  register: async (body: RegisterRequest) => {
    const res = await api.post<ApiResponse<RegisterResponse>>('/api/auth/register', body);
    return res.data.data;
  },
  logout: async () => {
    await api.post('/api/auth/logout');
  },
};
