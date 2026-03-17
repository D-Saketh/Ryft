export type Role = 'admin' | 'employee';

export interface User {
  id: string;
  name: string;
  email?: string;
  role: Role;
  avatar: string;
  teamId: string | null;
  designation?: string;
  joinedAt?: string;
  // Backend fields
  githubId?: number;
  login?: string;
  avatarUrl?: string;
}
