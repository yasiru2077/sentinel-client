// ── Auth ────────────────────────────────────────────────────
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  jobTitle: string;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  userId: string;
  username: string;
  email: string;
}

// Backend RegisterResponse returns same shape as LoginResponse plus jobTitle
export interface RegisterResponse {
  accessToken: string;
  tokenType: string;
  userId: string;
  username: string;
  email: string;
  jobTitle: string;
}

// ── Company ─────────────────────────────────────────────────
export interface CompanyResponse {
  id: string;
  companyName: string;
  createdById: string;
  createdAt: string;
}

export interface CreateCompanyRequest {
  companyName: string;
  jobPosition: string;
}

// Matches backend RoleResponse exactly: id, userId, username, companyId, jobPosition, roleType
export interface RoleResponse {
  id: string;
  userId: string;
  username: string;
  companyId: string;
  jobPosition: string;
  roleType: 'ADMIN' | 'MEMBER';
}

// ── Join Requests ────────────────────────────────────────────
export type JoinStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface JoinRequestResponse {
  id: string;
  userId: string;
  username: string;
  companyId: string;
  companyName: string;
  status: JoinStatus;
  createdAt: string;
}

export interface CreateJoinRequestRequest {
  companyName: string;
}

export interface ApproveJoinRequestRequest {
  roleType: 'ADMIN' | 'MEMBER';
}

// ── Project ──────────────────────────────────────────────────
export interface ProjectResponse {
  id: string;
  companyId: string;
  projectName: string;
  description: string;
  createdById: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProjectRequest {
  projectName: string;
  description?: string;
}

// ── Project Members ──────────────────────────────────────────
// Matches backend ProjectMemberResponse exactly
export interface ProjectMemberResponse {
  id: string;
  projectId: string;
  userId: string;
  username: string;
  addedById: string;
  createdAt: string;
}

export interface AddProjectMemberRequest {
  userId: string;
}

// ── Stage ────────────────────────────────────────────────────
export interface StageResponse {
  id: string;
  projectId: string;
  stageName: string;
  orderIndex: number;
  createdById: string;
  createdAt: string;
}

export interface CreateStageRequest {
  stageName: string;
}

export interface UpdateStageRequest {
  stageName: string;
}

export interface ReorderStageRequest {
  newOrderIndex: number;
}

// ── Task ─────────────────────────────────────────────────────
export type Priority = 'URGENT' | 'HIGH' | 'NORMAL' | 'LOW';

export interface TaskResponse {
  id: string;
  projectId: string;
  stageId: string;
  stageName: string;
  createdById: string;
  createdByUsername: string;
  priority: Priority;
  title: string;
  description: string;
  createdAt: string;
  updatedAt: string;
}

export interface TaskRequest {
  title: string;
  description?: string;
  stageId: string;
  priority: Priority;
}

// ── API Response wrapper ─────────────────────────────────────
export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}
