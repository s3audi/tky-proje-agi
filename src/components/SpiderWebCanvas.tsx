import React, { useMemo, useRef, useState } from 'react';
import {
  Compass,
  Eye,
  EyeOff,
  Grid,
  Link2,
  Maximize2,
  Minus,
  Plus,
  Sparkles,
} from 'lucide-react';
import {
  PlatformHubPosition,
  PlatformType,
  ProjectEdge,
  ProjectNode,
} from '../types';
import {
  PDCA_META,
  PLATFORMS,
  RELATION_META,
  STATUS_META,
} from '../data/platforms';
import {
  CORE_PLATFORMS,
  getHubId,
  getPlatformFromHubId,
} from '../utils/mindmapLayout';

interface SpiderWebCanvasProps {
  nodes: ProjectNode[];
  edges: ProjectEdge[];
  hubPositions: Record<PlatformType, PlatformHubPosition>;
  selectedNodeId: string | null;
  selectedPlatformHub: PlatformType | null;
  matchingIds: Set<string>;
  connectMode: boolean;
  connectSourceId: string | null;
  onSelectNode: (id: string | null) => void;
  onSelectPlatformHub: (platform: PlatformType | null) => void;
  onQuickAddProject: (platform: PlatformType) => void;
  onMoveNode: (id: string, x: number, y: number) => void;
  onMoveHub: (platform: PlatformType, x: number, y: number) => void;
  onConnectClick: (id: string) => void;
  onToggleConnectMode: () => void;
  onAutoLayout: () => void;
}

const ROOT_RADIUS = 44;
const HUB_NODE_RADIUS = 32;
const PROJECT_RADIUS = 29;

export const SpiderWebCanvas: React.FC<SpiderWebCanvasProps> = ({
  nodes,
  edges,
  hubPositions,
  selectedNodeId,
  selectedPlatformHub,
  matchingIds,
  connectMode,
  connectSourceId,
  onSelectNode,
  onSelectPlatformHub,
  onQuickAddProject,
  onMoveNode,
  onMoveHub,
  onConnectClick,
  onToggleConnectMode,
  onAutoLayout,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(0.88);
  const [showWebGrid, setShowWebGrid] = useState(true);
  const [showCrossLinks, setShowCrossLinks] = useState(true);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);

  const dragState = useRef<{
    type: 'pan' | 'node' | 'hub';
    nodeId?: string;
    platform?: PlatformType;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const visiblePlatforms = useMemo(() => {
    const hasOther = nodes.some((n) => n.platform === 'other');
    return hasOther ? [...CORE_PLATFORMS, 'other' as PlatformType] : CORE_PLATFORMS;
  }, [nodes]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, ProjectNode>();
    for (const n of nodes) map.set(n.id, n);
    return map;
  }, [nodes]);

  const platformStats = useMemo(() => {
    const stats = {} as Record<PlatformType, { count: number; avg: number }>;
    for (const p of visiblePlatforms) {
      const items = nodes.filter((n) => n.platform === p);
      const avg =
        items.length > 0
          ? Math.round(
              items.reduce((s, n) => s + n.qualityScore, 0) / items.length
            )
          : 0;
      stats[p] = { count: items.length, avg };
    }
    return stats;
  }, [nodes, visiblePlatforms]);

  const overallAvg = useMemo(() => {
    if (nodes.length === 0) return 0;
    return Math.round(
      nodes.reduce((s, n) => s + n.qualityScore, 0) / nodes.length
    );
  }, [nodes]);

  const resolveEndpoint = (
    id: string
  ): { x: number; y: number; radius: number; label: string } | null => {
    const hubPlatform = getPlatformFromHubId(id);
    if (hubPlatform) {
      const pos = hubPositions[hubPlatform];
      if (!pos) return null;
      return {
        x: pos.x,
        y: pos.y,
        radius: HUB_NODE_RADIUS,
        label: PLATFORMS[hubPlatform].label,
      };
    }
    const proj = nodeMap.get(id);
    if (!proj) return null;
    return {
      x: proj.x,
      y: proj.y,
      radius: PROJECT_RADIUS,
      label: proj.name,
    };
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.09 : 0.92;
    setZoom((z) =>
      Math.min(2.2, Math.max(0.38, Number((z * factor).toFixed(3))))
    );
  };

  const handleBgPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('[data-graph-entity]')) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragState.current = {
      type: 'pan',
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: pan.x,
      origY: pan.y,
      moved: false,
    };
  };

  const handleNodePointerDown = (e: React.PointerEvent, node: ProjectNode) => {
    e.stopPropagation();
    if (connectMode) {
      onConnectClick(node.id);
      return;
    }
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragState.current = {
      type: 'node',
      nodeId: node.id,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: node.x,
      origY: node.y,
      moved: false,
    };
  };

  const handleHubPointerDown = (
    e: React.PointerEvent,
    platform: PlatformType
  ) => {
    e.stopPropagation();
    if ((e.target as HTMLElement).closest('[data-quick-add]')) return;
    if (connectMode) {
      onConnectClick(getHubId(platform));
      return;
    }
    const pos = hubPositions[platform] ?? { x: 0, y: 0 };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    dragState.current = {
      type: 'hub',
      platform,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: pos.x,
      origY: pos.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const state = dragState.current;
    if (!state) return;
    const dx = e.clientX - state.startClientX;
    const dy = e.clientY - state.startClientY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      state.moved = true;
    }
    if (state.type === 'pan') {
      setPan({ x: state.origX + dx, y: state.origY + dy });
    } else if (state.type === 'node' && state.nodeId) {
      onMoveNode(
        state.nodeId,
        Math.round(state.origX + dx / zoom),
        Math.round(state.origY + dy / zoom)
      );
    } else if (state.type === 'hub' && state.platform) {
      onMoveHub(
        state.platform,
        Math.round(state.origX + dx / zoom),
        Math.round(state.origY + dy / zoom)
      );
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const state = dragState.current;
    dragState.current = null;
    if (!state) return;
    if (!state.moved) {
      if (state.type === 'node' && state.nodeId) {
        onSelectPlatformHub(null);
        onSelectNode(state.nodeId);
      } else if (state.type === 'hub' && state.platform) {
        onSelectNode(null);
        onSelectPlatformHub(state.platform);
      } else if (state.type === 'pan') {
        if (!(e.target as HTMLElement).closest('[data-canvas-ui]')) {
          onSelectNode(null);
          onSelectPlatformHub(null);
        }
      }
    }
  };

  const resetView = () => {
    setPan({ x: 0, y: 0 });
    setZoom(0.88);
  };

  const qualityStrokeColor = (score: number) => {
    if (score >= 80) return '#34D399';
    if (score >= 55) return '#FBBF24';
    return '#F87171';
  };

  const circumference = 2 * Math.PI * (PROJECT_RADIUS - 2.5);
  const connectSourceInfo = connectSourceId
    ? resolveEndpoint(connectSourceId)
    : null;

  return (
    <div
      ref={containerRef}
      onWheel={handleWheel}
      onPointerDown={handleBgPointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      className={`relative h-full w-full select-none overflow-hidden bg-[#080C14] ${
        connectMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
      }`}
    >
      {/* Subtle radial background aura */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, rgba(79, 142, 247, 0.09) 0%, rgba(168, 85, 247, 0.04) 38%, rgba(8, 12, 20, 0) 72%)',
        }}
      />

      {/* Connect Mode Banner */}
      {connectMode && (
        <div
          data-canvas-ui
          className="absolute left-1/2 top-4 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-indigo-400/50 bg-indigo-950/90 px-4 py-1.5 text-xs font-medium text-indigo-100 shadow-lg backdrop-blur-md"
        >
          <Link2 className="h-3.5 w-3.5 text-indigo-300" />
          {connectSourceInfo
            ? `2. bağlantı hedefini seçin (Kaynak: ${connectSourceInfo.label})`
            : 'Çapraz bağ başlatmak için bir projeye veya platforma tıklayın'}
          <button
            type="button"
            onClick={onToggleConnectMode}
            className="ml-1 rounded-full bg-indigo-500/30 px-2 py-0.5 text-[11px] text-white hover:bg-indigo-500/50"
          >
            Kapat
          </button>
        </div>
      )}

      {/* Main SVG World */}
      <svg className="h-full w-full">
        <defs>
          <marker
            id="arrow-cross"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="rgba(148,163,184,0.75)" />
          </marker>
          <marker
            id="arrow-cross-active"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#A5B4FC" />
          </marker>
        </defs>

        <g
          transform={`translate(${
            (containerRef.current?.clientWidth ?? 1000) / 2 + pan.x
          }, ${
            (containerRef.current?.clientHeight ?? 680) / 2 + pan.y
          }) scale(${zoom})`}
        >
          {/* Spider-Web Concentric Rings */}
          {showWebGrid && (
            <g className="pointer-events-none">
              {[
                { r: 195, label: 'Platform Dalları' },
                { r: 355, label: 'Proje Düğümleri' },
                { r: 495, label: 'Dış Halka' },
              ].map((ring, idx) => (
                <g key={ring.r}>
                  <circle
                    cx={0}
                    cy={0}
                    r={ring.r}
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.11)"
                    strokeWidth={idx === 0 ? 1.2 : 1}
                    strokeDasharray={idx === 1 ? '4 6' : undefined}
                  />
                  <text
                    x={10}
                    y={-ring.r + 14}
                    fill="rgba(148, 163, 184, 0.32)"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {ring.label}
                  </text>
                </g>
              ))}
              {Array.from({ length: 14 }).map((_, i) => {
                const angle = (i * Math.PI * 2) / 14;
                return (
                  <line
                    key={i}
                    x1={0}
                    y1={0}
                    x2={Math.cos(angle) * 540}
                    y2={Math.sin(angle) * 540}
                    stroke="rgba(148, 163, 184, 0.06)"
                    strokeWidth={1}
                  />
                );
              })}
            </g>
          )}

          {/* 1. Primary Mindmap Trunk Branches: TKY Center -> Platform Hubs */}
          {visiblePlatforms.map((platform) => {
            const hub = hubPositions[platform];
            if (!hub) return null;
            const meta = PLATFORMS[platform];
            const isHighlighted = selectedPlatformHub === platform;
            return (
              <line
                key={`trunk-${platform}`}
                x1={0}
                y1={0}
                x2={hub.x}
                y2={hub.y}
                stroke={meta.color}
                strokeOpacity={isHighlighted ? 0.78 : 0.34}
                strokeWidth={isHighlighted ? 3.2 : 2.2}
              />
            );
          })}

          {/* 2. Primary Mindmap Child Branches: Platform Hub -> Project Nodes */}
          {nodes.map((node) => {
            const hub = hubPositions[node.platform];
            if (!hub) return null;
            const meta = PLATFORMS[node.platform];
            const isHighlighted =
              selectedNodeId === node.id ||
              selectedPlatformHub === node.platform;
            const isMatched = matchingIds.has(node.id);

            // Smooth organic Mindmap quadratic curve from platform hub to child project
            const mx = (hub.x + node.x) / 2;
            const my = (hub.y + node.y) / 2;
            const cx = hub.x + (node.x - hub.x) * 0.45;
            const cy = hub.y + (node.y - hub.y) * 0.18;
            const ctrlX = (mx + cx) / 2;
            const ctrlY = (my + cy) / 2;

            return (
              <path
                key={`branch-${node.id}`}
                d={`M ${hub.x} ${hub.y} Q ${ctrlX} ${ctrlY} ${node.x} ${node.y}`}
                fill="none"
                stroke={meta.color}
                strokeOpacity={!isMatched ? 0.12 : isHighlighted ? 0.92 : 0.52}
                strokeWidth={isHighlighted ? 2.6 : 1.8}
              />
            );
          })}

          {/* 3. Cross-Platform Links (2. / Çapraz Bağlar — Spider-Web Overlay) */}
          {showCrossLinks &&
            edges.map((edge) => {
              const source = resolveEndpoint(edge.sourceId);
              const target = resolveEndpoint(edge.targetId);
              if (!source || !target) return null;

              const dx = target.x - source.x;
              const dy = target.y - source.y;
              const dist = Math.hypot(dx, dy) || 1;
              const ux = dx / dist;
              const uy = dy / dist;

              const x1 = source.x + ux * (source.radius + 4);
              const y1 = source.y + uy * (source.radius + 4);
              const x2 = target.x - ux * (target.radius + 8);
              const y2 = target.y - uy * (target.radius + 8);

              // Pronounced arc so cross-links stay visually distinct from Mindmap branches
              const curveOffset = Math.min(70, Math.max(26, dist * 0.14));
              const mx = (x1 + x2) / 2 - uy * curveOffset;
              const my = (y1 + y2) / 2 + ux * curveOffset;

              const isHighlighted =
                selectedNodeId === edge.sourceId ||
                selectedNodeId === edge.targetId ||
                hoveredEdgeId === edge.id;
              const relMeta = RELATION_META[edge.relation];

              return (
                <g
                  key={edge.id}
                  onMouseEnter={() => setHoveredEdgeId(edge.id)}
                  onMouseLeave={() => setHoveredEdgeId(null)}
                  style={{ opacity: isHighlighted ? 1 : 0.65 }}
                >
                  <path
                    d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
                    fill="none"
                    stroke={relMeta.color}
                    strokeWidth={isHighlighted ? 2.4 : 1.5}
                    strokeDasharray="6 4"
                    markerEnd={
                      isHighlighted
                        ? 'url(#arrow-cross-active)'
                        : 'url(#arrow-cross)'
                    }
                  />
                  {(edge.label || isHighlighted) && (
                    <g transform={`translate(${mx}, ${my})`}>
                      <rect
                        x={-((edge.label || relMeta.label).length * 3.1 + 8)}
                        y={-9.5}
                        width={(edge.label || relMeta.label).length * 6.2 + 16}
                        height={19}
                        rx={9.5}
                        fill="#0B1120"
                        stroke={relMeta.color}
                        strokeOpacity={isHighlighted ? 0.95 : 0.55}
                        strokeWidth={1}
                      />
                      <text
                        textAnchor="middle"
                        y={3}
                        fontSize="9.5"
                        fill={isHighlighted ? '#F8FAFC' : '#CBD5E1'}
                        fontFamily="Inter, sans-serif"
                      >
                        {edge.label || relMeta.label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

          {/* 4. Central TKY Root Node (0, 0) */}
          <g className="pointer-events-none">
            <circle
              r={ROOT_RADIUS + 14}
              fill="rgba(99, 102, 241, 0.18)"
              className="animate-pulse-slow"
            />
            <circle
              r={ROOT_RADIUS}
              fill="#0F172A"
              stroke="#818CF8"
              strokeWidth={2.5}
            />
            <text
              y={-9}
              textAnchor="middle"
              fill="#A5B4FC"
              fontSize="11"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              TKY
            </text>
            <text
              y={8}
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="15"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
            >
              {overallAvg}
            </text>
            <text
              y={22}
              textAnchor="middle"
              fill="#94A3B8"
              fontSize="8.5"
              fontFamily="Inter, sans-serif"
            >
              {nodes.length} proje
            </text>
          </g>

          {/* 5. Platform Hub Nodes (Mindmap Primary Branches) */}
          {visiblePlatforms.map((platform) => {
            const pos = hubPositions[platform];
            if (!pos) return null;
            const meta = PLATFORMS[platform];
            const stat = platformStats[platform] ?? { count: 0, avg: 0 };
            const isSelected = selectedPlatformHub === platform;
            const isConnectSource = connectSourceId === getHubId(platform);

            return (
              <g
                key={`hub-${platform}`}
                data-graph-entity
                transform={`translate(${pos.x}, ${pos.y})`}
                onPointerDown={(e) => handleHubPointerDown(e, platform)}
                style={{ cursor: connectMode ? 'crosshair' : 'pointer' }}
              >
                <circle
                  r={HUB_NODE_RADIUS + (isSelected || isConnectSource ? 10 : 5)}
                  fill={meta.glow}
                  fillOpacity={isSelected || isConnectSource ? 0.36 : 0.16}
                />
                <circle
                  r={HUB_NODE_RADIUS}
                  fill="#0B1221"
                  stroke={isSelected || isConnectSource ? '#FFFFFF' : meta.color}
                  strokeWidth={isSelected || isConnectSource ? 2.6 : 2}
                />

                {/* Platform Short Code */}
                <text
                  y={-2}
                  textAnchor="middle"
                  fill={meta.color}
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {meta.short}
                </text>
                <text
                  y={12}
                  textAnchor="middle"
                  fill="#CBD5E1"
                  fontSize="9.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {stat.count} dal
                </text>

                {/* Quick '+' Add Child Project Button right on Platform Hub */}
                <g
                  data-quick-add
                  transform={`translate(${HUB_NODE_RADIUS - 3}, ${-HUB_NODE_RADIUS + 4})`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onQuickAddProject(platform);
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <title>{meta.label} altına yeni proje ekle</title>
                  <circle
                    r={11}
                    fill={meta.color}
                    stroke="#080C14"
                    strokeWidth={2}
                  />
                  <text
                    y={4}
                    textAnchor="middle"
                    fill="#080C14"
                    fontSize="14"
                    fontWeight="800"
                    fontFamily="Inter, sans-serif"
                  >
                    +
                  </text>
                </g>

                {/* Platform Label */}
                <g transform={`translate(0, ${HUB_NODE_RADIUS + 14})`}>
                  <rect
                    x={-48}
                    y={-9.5}
                    width={96}
                    height={19}
                    rx={9.5}
                    fill="rgba(15, 23, 42, 0.92)"
                    stroke={meta.color}
                    strokeOpacity={isSelected ? 0.95 : 0.45}
                    strokeWidth={1}
                  />
                  <text
                    y={3}
                    textAnchor="middle"
                    fill="#F8FAFC"
                    fontSize="10"
                    fontWeight="600"
                    fontFamily="Inter, sans-serif"
                  >
                    {meta.label}
                  </text>
                </g>
              </g>
            );
          })}

          {/* 6. Child Project Nodes */}
          {nodes.map((node) => {
            const platform = PLATFORMS[node.platform];
            const pdca = PDCA_META[node.pdca];
            const status = STATUS_META[node.status];
            const isSelected = selectedNodeId === node.id;
            const isConnectSource = connectSourceId === node.id;
            const isMatched = matchingIds.has(node.id);
            const scoreDash =
              circumference -
              (Math.max(0, Math.min(100, node.qualityScore)) / 100) *
                circumference;

            return (
              <g
                key={node.id}
                data-graph-entity
                transform={`translate(${node.x}, ${node.y})`}
                onPointerDown={(e) => handleNodePointerDown(e, node)}
                style={{
                  opacity: isMatched ? 1 : 0.2,
                  cursor: connectMode ? 'crosshair' : 'pointer',
                }}
              >
                <circle
                  r={PROJECT_RADIUS + (isSelected || isConnectSource ? 9 : 4)}
                  fill={platform.glow}
                  fillOpacity={isSelected || isConnectSource ? 0.35 : 0.12}
                />

                <circle
                  r={PROJECT_RADIUS}
                  fill="#0F172A"
                  stroke={
                    isSelected || isConnectSource ? '#FFFFFF' : platform.color
                  }
                  strokeWidth={isSelected || isConnectSource ? 2.4 : 1.6}
                />

                {/* Quality Score Ring */}
                <circle
                  r={PROJECT_RADIUS - 2.5}
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.16)"
                  strokeWidth={2.5}
                />
                <circle
                  r={PROJECT_RADIUS - 2.5}
                  fill="none"
                  stroke={qualityStrokeColor(node.qualityScore)}
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={scoreDash}
                  transform="rotate(-90)"
                />

                {/* Quality Score inside node */}
                <text
                  y={4.5}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize="12.5"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {node.qualityScore}
                </text>

                {/* PUKÖ Badge */}
                <g
                  transform={`translate(${PROJECT_RADIUS - 5}, ${-PROJECT_RADIUS + 5})`}
                >
                  <circle
                    r={9.5}
                    fill="#0B0F19"
                    stroke={pdca.color}
                    strokeWidth={1.5}
                  />
                  <text
                    y={3.2}
                    textAnchor="middle"
                    fill={pdca.color}
                    fontSize="9"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {node.pdca}
                  </text>
                </g>

                {/* Status Dot */}
                <circle
                  cx={-PROJECT_RADIUS + 6}
                  cy={-PROJECT_RADIUS + 6}
                  r={4.5}
                  fill={status.color}
                  stroke="#0B0F19"
                  strokeWidth={1.8}
                />

                {/* Project Title Label */}
                <g transform={`translate(0, ${PROJECT_RADIUS + 15})`}>
                  <rect
                    x={-Math.min(86, Math.max(48, node.name.length * 3.3 + 10))}
                    y={-10}
                    width={Math.min(172, Math.max(96, node.name.length * 6.6 + 20))}
                    height={20}
                    rx={7}
                    fill="rgba(15, 23, 42, 0.92)"
                    stroke={isSelected ? platform.color : 'rgba(51, 65, 85, 0.8)'}
                    strokeWidth={1}
                  />
                  <text
                    y={3.2}
                    textAnchor="middle"
                    fill="#F1F5F9"
                    fontSize="10.5"
                    fontWeight="500"
                    fontFamily="Inter, sans-serif"
                  >
                    {node.name.length > 22
                      ? `${node.name.slice(0, 21)}…`
                      : node.name}
                  </text>
                </g>
              </g>
            );
          })}
        </g>
      </svg>

      {/* Bottom-Left Canvas Controls */}
      <div
        data-canvas-ui
        className="absolute bottom-4 left-4 z-10 flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/90 p-1.5 shadow-xl backdrop-blur-md"
      >
        <button
          type="button"
          onClick={() =>
            setZoom((z) => Math.min(2.2, Number((z + 0.14).toFixed(2))))
          }
          title="Yakınlaştır"
          className="rounded-lg p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          <Plus className="h-4 w-4" />
        </button>
        <span className="min-w-[42px] text-center font-mono text-xs text-slate-400">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() =>
            setZoom((z) => Math.max(0.38, Number((z - 0.14).toFixed(2))))
          }
          title="Uzaklaştır"
          className="rounded-lg p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          <Minus className="h-4 w-4" />
        </button>
        <div className="mx-0.5 h-4 w-px bg-slate-800" />
        <button
          type="button"
          onClick={resetView}
          title="Görünümü Ortala"
          className="rounded-lg p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          <Maximize2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setShowWebGrid((v) => !v)}
          title="Halkaları Göster/Gizle"
          className={`rounded-lg p-2 transition ${
            showWebGrid
              ? 'bg-indigo-500/20 text-indigo-300'
              : 'text-slate-400 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Grid className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setShowCrossLinks((v) => !v)}
          title="2. Çapraz Bağları Göster/Gizle"
          className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium transition ${
            showCrossLinks
              ? 'bg-purple-500/20 text-purple-200'
              : 'text-slate-400 hover:bg-slate-800 hover:text-white'
          }`}
        >
          {showCrossLinks ? (
            <Eye className="h-3.5 w-3.5" />
          ) : (
            <EyeOff className="h-3.5 w-3.5" />
          )}
          <span className="hidden sm:inline">Çapraz Bağlar</span>
        </button>
        <button
          type="button"
          onClick={onAutoLayout}
          title="Mindmap Düzenine Otomatik Diz"
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          <Compass className="h-3.5 w-3.5 text-cyan-400" />
          <span className="hidden sm:inline">Mindmap Diz</span>
        </button>
        <button
          type="button"
          onClick={onToggleConnectMode}
          title="Projeler Arası 2. Çapraz Bağ Kur"
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
            connectMode
              ? 'bg-indigo-600 text-white'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Link2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">2. Bağ Kur</span>
        </button>
      </div>

      {/* Bottom-Right Subtle Legend */}
      <div
        data-canvas-ui
        className="pointer-events-none absolute bottom-4 right-4 hidden items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-950/80 px-3 py-2 text-[11px] text-slate-400 backdrop-blur-md xl:flex"
      >
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 rounded bg-indigo-400" />
          Mindmap Dalı
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0.5 w-4 border-t-2 border-dashed border-pink-400" />
          2. Çapraz Bağ
        </span>
        <span className="inline-flex items-center gap-1">
          <Sparkles className="h-3 w-3 text-indigo-400" />
          Platformdaki &quot;+&quot; ile dal ekleyin
        </span>
      </div>
    </div>
  );
};
