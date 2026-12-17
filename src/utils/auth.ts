import { AuthUser, TkyWorkspaceData } from '../types';
import { INITIAL_EDGES, INITIAL_NODES } from '../data/platforms';

const USER_STORAGE_KEY = 'tky_spider_auth_user_v1';
const CLIENT_ID_STORAGE_KEY = 'tky_google_client_id_v1';

export function getGoogleClientId(): string {
  const envId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim();
  if (envId) return envId;
  try {
    return localStorage.getItem(CLIENT_ID_STORAGE_KEY)?.trim() || '';
  } catch {
    return '';
  }
}

export function saveGoogleClientId(clientId: string): void {
  try {
    const trimmed = clientId.trim();
    if (trimmed) {
      localStorage.setItem(CLIENT_ID_STORAGE_KEY, trimmed);
    } else {
      localStorage.removeItem(CLIENT_ID_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export function decodeGoogleJwt(credential: string): AuthUser | null {
  try {
    const parts = credential.split('.');
    if (parts.length < 2) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const jsonPayload = decodeURIComponent(
      atob(padded)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    const payload = JSON.parse(jsonPayload) as {
      sub?: string;
      name?: string;
      email?: string;
      picture?: string;
    };
    if (!payload.sub || !payload.email) return null;
    return {
      id: payload.sub,
      name: payload.name || payload.email.split('@')[0],
      email: payload.email,
      picture: payload.picture,
      mode: 'google',
    };
  } catch {
    return null;
  }
}

export function loadSavedUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function saveUser(user: AuthUser | null): void {
  try {
    if (user) {
      localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user));
    } else {
      localStorage.removeItem(USER_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
}

function workspaceKey(userId: string): string {
  return `tky_spider_workspace_v1_${userId}`;
}

export function loadWorkspace(userId: string): TkyWorkspaceData {
  try {
    const raw = localStorage.getItem(workspaceKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw) as TkyWorkspaceData;
      if (Array.isArray(parsed.nodes) && Array.isArray(parsed.edges)) {
        return parsed;
      }
    }
  } catch {
    // fallback to starter data
  }
  return {
    nodes: INITIAL_NODES,
    edges: INITIAL_EDGES,
    version: 1,
  };
}

export function saveWorkspace(userId: string, data: TkyWorkspaceData): void {
  try {
    localStorage.setItem(workspaceKey(userId), JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}
