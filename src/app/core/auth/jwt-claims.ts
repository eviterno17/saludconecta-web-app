import { UserRole } from '../models/clinical.models';

export interface JwtClaims {
  sub?: string;
  role?: UserRole;
  patientId?: string;
  establishmentId?: string;
  sid?: string;
  exp?: number;
}

export function parseJwtClaims(token: string): JwtClaims | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2) {
      return null;
    }
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const json = atob(padded);
    return JSON.parse(json) as JwtClaims;
  } catch {
    return null;
  }
}
