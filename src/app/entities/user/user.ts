export interface SessionUser {
  id: number;
  email: string;
  fullName: string;
  phoneNumber: string | null;
  emailConfirmed: boolean;
  roles: string[];
}

export interface User {
  id: number;
  email: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  secondLastName: string | null;
  fullName: string;
  phoneNumber: string | null;
  roleIds: number[];
  roles: string[];
  isActive: boolean;
  lastLoginDate: string | null;
  createdDate: string;
  modifiedDate: string | null;
}

export interface CreateUserInput {
  email: string;
  firstName: string;
  middleName: string | null;
  lastName: string;
  secondLastName: string | null;
  phoneNumber: string | null;
  roleIds: number[];
  password: string;
}

export interface UpdateUserInput {
  firstName: string;
  middleName: string | null;
  lastName: string;
  secondLastName: string | null;
  phoneNumber: string | null;
  roleIds: number[];
  isActive: boolean;
}
