import { AuthUser, TkyWorkspaceData } from '../types';
import { INITIAL_EDGES, INITIAL_NODES } from '../data/platforms';
import { computeMindmapLayout, getDefaultHubPositions } from './mindmapLayout';

const USER_STORAGE_KEY = 'tky_spider_auth_user_v1';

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
  return `tky_spider_workspace_v2_${userId}`;
}

export function loadWorkspace(userId: string): TkyWorkspaceData {
  try {
    const raw = localStorage.getItem(workspaceKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw) as TkyWorkspaceData;
      if (Array.isArray(parsed.nodes) && Array.isArray(parsed.edges)) {
        return {
          ...parsed,
          hubPositions: {
            ...getDefaultHubPositions(),
            ...(parsed.hubPositions ?? {}),
          },
        };
      }
    }
  } catch {
    // fallback to starter data
  }
  const laidOut = computeMindmapLayout(INITIAL_NODES);
  return {
    nodes: laidOut.nodes,
    edges: INITIAL_EDGES,
    hubPositions: laidOut.hubPositions,
    version: 2,
  };
}

export function saveWorkspace(userId: string, data: TkyWorkspaceData): void {
  try {
    localStorage.setItem(workspaceKey(userId), JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}
