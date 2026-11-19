import { SessionUser } from '../user/user';

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResult {
  expiresAt: string;
  sessionEndsAt: string;
  user: SessionUser;
}

export interface ChangePasswordInput {
  currentPassword: string;
  newPassword: string;
}

export interface RecoverPasswordInput {
  token: string;
  newPassword: string;
}

export interface RefreshResult {
  expiresAt: string;
  sessionEndsAt: string;
}

export interface Permissions {
  pages: string[];
}
