export interface Role {
  id: number;
  name: string;
  isSystem: boolean;
  pageIds: number[];
  userCount: number;
  createdDate: string;
  modifiedDate: string | null;
}

export interface RoleInput {
  name: string;
}
