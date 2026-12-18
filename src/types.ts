export type PlatformType =
  | 'aistudio'
  | 'antigravity'
  | 'arena'
  | 'codex'
  | 'chatgpt'
  | 'figma'
  | 'static-html'
  | 'other';

export type PdcaPhase = 'P' | 'U' | 'K' | 'O';

export type ProjectStatus = 'fikir' | 'aktif' | 'test' | 'canli' | 'arsiv';

export type RelationType =
  | 'tasarim-kod'
  | 'prompt-akisi'
  | 'api-veri'
  | 'kalite-revizyon'
  | 'bagimlilik';

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface PdcaNotes {
  P: string; // Planla
  U: string; // Uygula
  K: string; // Kontrol Et
  O: string; // Önlem Al
}

export interface ProjectNode {
  id: string;
  name: string;
  platform: PlatformType;
  status: ProjectStatus;
  pdca: PdcaPhase;
  qualityScore: number; // 0-100
  url: string;
  repoUrl: string;
  description: string;
  tags: string[];
  notes: PdcaNotes;
  checklist: ChecklistItem[];
  x: number; // Canvas world coordinate (center = 0, 0)
  y: number;
  updatedAt: string;
}

export interface PlatformHubPosition {
  x: number;
  y: number;
}

export interface ProjectEdge {
  id: string;
  sourceId: string;
  targetId: string;
  relation: RelationType;
  label: string;
}

export interface TkyWorkspaceData {
  nodes: ProjectNode[];
  edges: ProjectEdge[];
  hubPositions?: Partial<Record<PlatformType, PlatformHubPosition>>;
  version: number;
  exportedAt?: string;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  picture?: string;
  mode: 'google' | 'demo';
}
