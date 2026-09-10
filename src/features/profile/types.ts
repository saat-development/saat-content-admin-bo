export type AdminRole = 'ADMIN';

export type AdminAccountStatus = 'ACTIVE' | 'INVITED' | 'DISABLED';

export type AdminProfile = {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  role: AdminRole;
  status: AdminAccountStatus;
  lastLoginAt: string | null;
  createdAt: string;
  hasAvatar: boolean;
};

export type UpdateProfileInput = Partial<{
  fullName: string;
  phone: string;
}>;
