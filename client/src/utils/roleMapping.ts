import { Role } from '../types';

export function mapBackendRole(backendRole: string | null): Role | null {
  if (backendRole === 'mentor') return 'admin';
  if (backendRole === 'intern') return 'employee';
  return null;
}
