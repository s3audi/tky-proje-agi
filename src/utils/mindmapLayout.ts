import { PlatformHubPosition, PlatformType, ProjectNode } from '../types';

export const CORE_PLATFORMS: PlatformType[] = [
  'aistudio',
  'antigravity',
  'arena',
  'codex',
  'chatgpt',
  'figma',
  'static-html',
];

export const HUB_RADIUS = 195;
export const CHILD_BASE_RADIUS = 355;

export function getHubId(platform: PlatformType): string {
  return `hub-${platform}`;
}

export function getPlatformFromHubId(id: string): PlatformType | null {
  if (!id.startsWith('hub-')) return null;
  return id.slice(4) as PlatformType;
}

export function getDefaultHubAngle(platform: PlatformType): number {
  const idx = CORE_PLATFORMS.indexOf(platform);
  if (idx === -1) return Math.PI / 2;
  // Distribute 7 core platforms evenly around the circle starting from top
  return (idx * Math.PI * 2) / CORE_PLATFORMS.length - Math.PI / 2;
}

export function getDefaultHubPositions(): Record<PlatformType, PlatformHubPosition> {
  const map = {} as Record<PlatformType, PlatformHubPosition>;
  CORE_PLATFORMS.forEach((p) => {
    const angle = getDefaultHubAngle(p);
    map[p] = {
      x: Math.round(Math.cos(angle) * HUB_RADIUS),
      y: Math.round(Math.sin(angle) * HUB_RADIUS),
    };
  });
  map.other = { x: 0, y: HUB_RADIUS + 85 };
  return map;
}

/**
 * Computes a clean radial Mindmap position for a newly added project node
 * branching directly off its platform hub.
 */
export function computeNewChildPosition(
  platform: PlatformType,
  existingNodes: ProjectNode[],
  hubPos: PlatformHubPosition
): { x: number; y: number } {
  const siblings = existingNodes.filter((n) => n.platform === platform);
  const count = siblings.length;
  const baseAngle = Math.atan2(hubPos.y, hubPos.x);

  // Fan children symmetrically around the hub's radial direction
  const stepAngle = 0.34; // ~19.5 degrees between sibling branches
  const offsetIndex =
    count === 0
      ? 0
      : count % 2 === 1
      ? Math.ceil(count / 2)
      : -Math.ceil(count / 2);

  const angle = baseAngle + offsetIndex * stepAngle;
  const tier = Math.floor(count / 5);
  const radius = 155 + tier * 115;

  return {
    x: Math.round(hubPos.x + Math.cos(angle) * radius),
    y: Math.round(hubPos.y + Math.sin(angle) * radius),
  };
}

/**
 * Re-arranges all platform hubs and their child project nodes into a balanced
 * radial Mindmap around the central TKY hub (0, 0).
 */
export function computeMindmapLayout(nodes: ProjectNode[]): {
  hubPositions: Record<PlatformType, PlatformHubPosition>;
  nodes: ProjectNode[];
} {
  const hubPositions = getDefaultHubPositions();
  const byPlatform = new Map<PlatformType, ProjectNode[]>();

  for (const node of nodes) {
    const list = byPlatform.get(node.platform) ?? [];
    list.push(node);
    byPlatform.set(node.platform, list);
  }

  const nextPos = new Map<string, { x: number; y: number }>();

  byPlatform.forEach((list, platform) => {
    const hub = hubPositions[platform] ?? { x: 0, y: HUB_RADIUS };
    const baseAngle = Math.atan2(hub.y, hub.x);
    const total = list.length;
    const spread = Math.min(0.92, Math.max(0.32, (total - 1) * 0.32));

    list.forEach((node, idx) => {
      const ratio = total === 1 ? 0 : idx / (total - 1) - 0.5;
      const angle = baseAngle + ratio * spread;
      const dist = 160 + (idx % 2 === 1 && total > 3 ? 42 : 0);
      nextPos.set(node.id, {
        x: Math.round(hub.x + Math.cos(angle) * dist),
        y: Math.round(hub.y + Math.sin(angle) * dist),
      });
    });
  });

  return {
    hubPositions,
    nodes: nodes.map((n) => {
      const p = nextPos.get(n.id);
      return p ? { ...n, x: p.x, y: p.y } : n;
    }),
  };
}
