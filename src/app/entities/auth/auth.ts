import { SessionUser } from '../user/user';

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResult {
  token: string;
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
  token: string;
  expiresAt: string;
  sessionEndsAt: string;
}

export interface Permissions {
  pages: string[];
}
