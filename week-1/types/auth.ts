export type ApplicationStatus =
  | 'APPLIED'
  | 'INTERVIEWING'
  | 'OFFER'
  | 'REJECTED';

export type UserRole = 'USER' | 'ADMIN';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  createdAt: string;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
}

export interface ApplicationCompany {
  id: string;
  name: string;
  website: string | null;
}

export interface Application {
  id: string;
  companyId: string;
  role: string;
  status: ApplicationStatus;
  appliedDate: string;
  notes: string | null;
  userId: string;
  createdAt: string;
  updatedAt: string;
  company: ApplicationCompany;
  _count?: { interviews: number };
}

export interface ApplicationsListResponse {
  data: Application[];
  pagination: {
    page: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
  };
}

export interface CreateApplicationBody {
  companyName: string;
  role: string;
  appliedDate: string;
  notes?: string | null;
}

export interface UpdateApplicationBody {
  status?: ApplicationStatus;
  role?: string;
  notes?: string | null;
  companyName?: string;
}
