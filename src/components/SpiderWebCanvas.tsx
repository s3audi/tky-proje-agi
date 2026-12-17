import React, { useMemo, useRef, useState } from 'react';
import {
  Compass,
  Grid,
  Link2,
  Maximize2,
  Minus,
  Plus,
  Sparkles,
} from 'lucide-react';
import { ProjectEdge, ProjectNode } from '../types';
import {
  PDCA_META,
  PLATFORMS,
  RELATION_META,
  STATUS_META,
} from '../data/platforms';

interface SpiderWebCanvasProps {
  nodes: ProjectNode[];
  edges: ProjectEdge[];
  selectedNodeId: string | null;
  matchingIds: Set<string>;
  connectMode: boolean;
  connectSourceId: string | null;
  onSelectNode: (id: string | null) => void;
  onMoveNode: (id: string, x: number, y: number) => void;
  onConnectClick: (id: string) => void;
  onToggleConnectMode: () => void;
  onAutoLayout: () => void;
}

const NODE_RADIUS = 38;

export const SpiderWebCanvas: React.FC<SpiderWebCanvasProps> = ({
  nodes,
  edges,
  selectedNodeId,
  matchingIds,
  connectMode,
  connectSourceId,
  onSelectNode,
  onMoveNode,
  onConnectClick,
  onToggleConnectMode,
  onAutoLayout,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [showWebGrid, setShowWebGrid] = useState(true);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);

  const dragState = useRef<{
    type: 'pan' | 'node';
    nodeId?: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const nodeMap = useMemo(() => {
    const map = new Map<string, ProjectNode>();
    for (const n of nodes) map.set(n.id, n);
    return map;
  }, [nodes]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.09 : 0.92;
    setZoom((z) => Math.min(2.2, Math.max(0.45, Number((z * factor).toFixed(3)))));
  };

  const handleBgPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('[data-node-id]')) return;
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
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    const state = dragState.current;
    dragState.current = null;
    if (!state) return;
    if (!state.moved) {
      if (state.type === 'node' && state.nodeId) {
        onSelectNode(state.nodeId);
      } else if (state.type === 'pan') {
        if (!(e.target as HTMLElement).closest('[data-canvas-ui]')) {
          onSelectNode(null);
        }
      }
    }
  };

  const resetView = () => {
    setPan({ x: 0, y: 0 });
    setZoom(1);
  };

  const qualityStrokeColor = (score: number) => {
    if (score >= 80) return '#34D399';
    if (score >= 55) return '#FBBF24';
    return '#F87171';
  };

  const circumference = 2 * Math.PI * (NODE_RADIUS - 3);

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
            'radial-gradient(circle at 50% 50%, rgba(79, 142, 247, 0.08) 0%, rgba(168, 85, 247, 0.03) 35%, rgba(8, 12, 20, 0) 70%)',
        }}
      />

      {/* Connect Mode Banner */}
      {connectMode && (
        <div
          data-canvas-ui
          className="absolute left-1/2 top-4 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full border border-indigo-400/50 bg-indigo-950/90 px-4 py-1.5 text-xs font-medium text-indigo-100 shadow-lg backdrop-blur-md"
        >
          <Link2 className="h-3.5 w-3.5 text-indigo-300" />
          {connectSourceId
            ? `Hedef düğüme tıklayın (Kaynak: ${nodeMap.get(connectSourceId)?.name ?? ''})`
            : 'Bağlantı başlatmak için bir proje düğümüne tıklayın'}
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
            id="arrow-default"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="rgba(148,163,184,0.65)" />
          </marker>
          <marker
            id="arrow-active"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#818CF8" />
          </marker>
        </defs>

        <g
          transform={`translate(${
            (containerRef.current?.clientWidth ?? 1000) / 2 + pan.x
          }, ${
            (containerRef.current?.clientHeight ?? 680) / 2 + pan.y
          }) scale(${zoom})`}
        >
          {/* Spider-Web Rings & Radial Silk Threads */}
          {showWebGrid && (
            <g className="pointer-events-none">
              {[
                { r: 120, label: 'Çekirdek • ≥85 TKY' },
                { r: 235, label: 'Aktif Halka • 65–84' },
                { r: 350, label: 'Gelişim & Test • <65' },
                { r: 465, label: 'Dış Çevre' },
              ].map((ring, idx) => (
                <g key={ring.r}>
                  <circle
                    cx={0}
                    cy={0}
                    r={ring.r}
                    fill="none"
                    stroke="rgba(148, 163, 184, 0.13)"
                    strokeWidth={idx === 0 ? 1.2 : 1}
                    strokeDasharray={idx % 2 === 1 ? '5 6' : undefined}
                  />
                  <text
                    x={8}
                    y={-ring.r + 14}
                    fill="rgba(148, 163, 184, 0.38)"
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {ring.label}
                  </text>
                </g>
              ))}
              {Array.from({ length: 12 }).map((_, i) => {
                const angle = (i * Math.PI * 2) / 12;
                return (
                  <line
                    key={i}
                    x1={0}
                    y1={0}
                    x2={Math.cos(angle) * 510}
                    y2={Math.sin(angle) * 510}
                    stroke="rgba(148, 163, 184, 0.09)"
                    strokeWidth={1}
                  />
                );
              })}
            </g>
          )}

          {/* Edges */}
          {edges.map((edge) => {
            const source = nodeMap.get(edge.sourceId);
            const target = nodeMap.get(edge.targetId);
            if (!source || !target) return null;

            const dx = target.x - source.x;
            const dy = target.y - source.y;
            const dist = Math.hypot(dx, dy) || 1;
            const ux = dx / dist;
            const uy = dy / dist;

            const x1 = source.x + ux * (NODE_RADIUS + 4);
            const y1 = source.y + uy * (NODE_RADIUS + 4);
            const x2 = target.x - ux * (NODE_RADIUS + 8);
            const y2 = target.y - uy * (NODE_RADIUS + 8);

            // Slight curve for visual elegance
            const mx = (x1 + x2) / 2 - uy * 18;
            const my = (y1 + y2) / 2 + ux * 18;

            const isHighlighted =
              selectedNodeId === edge.sourceId ||
              selectedNodeId === edge.targetId ||
              hoveredEdgeId === edge.id;
            const isDimmed =
              !matchingIds.has(edge.sourceId) && !matchingIds.has(edge.targetId);
            const relMeta = RELATION_META[edge.relation];

            return (
              <g
                key={edge.id}
                onMouseEnter={() => setHoveredEdgeId(edge.id)}
                onMouseLeave={() => setHoveredEdgeId(null)}
                style={{ opacity: isDimmed ? 0.14 : isHighlighted ? 1 : 0.6 }}
              >
                <path
                  d={`M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`}
                  fill="none"
                  stroke={isHighlighted ? relMeta.color : 'rgba(148, 163, 184, 0.4)'}
                  strokeWidth={isHighlighted ? 2.4 : 1.5}
                  markerEnd={isHighlighted ? 'url(#arrow-active)' : 'url(#arrow-default)'}
                />
                {(edge.label || isHighlighted) && (
                  <g transform={`translate(${mx}, ${my})`}>
                    <rect
                      x={-((edge.label || relMeta.label).length * 3.2 + 8)}
                      y={-10}
                      width={(edge.label || relMeta.label).length * 6.4 + 16}
                      height={19}
                      rx={9.5}
                      fill="#0F172A"
                      stroke={isHighlighted ? relMeta.color : 'rgba(148,163,184,0.28)'}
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

          {/* Project Nodes */}
          {nodes.map((node) => {
            const platform = PLATFORMS[node.platform];
            const pdca = PDCA_META[node.pdca];
            const status = STATUS_META[node.status];
            const isSelected = selectedNodeId === node.id;
            const isConnectSource = connectSourceId === node.id;
            const isMatched = matchingIds.has(node.id);
            const scoreDash =
              circumference - (Math.max(0, Math.min(100, node.qualityScore)) / 100) * circumference;

            return (
              <g
                key={node.id}
                data-node-id={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                onPointerDown={(e) => handleNodePointerDown(e, node)}
                style={{
                  opacity: isMatched ? 1 : 0.22,
                  cursor: connectMode ? 'crosshair' : 'pointer',
                }}
              >
                {/* Outer Selection / Platform Glow */}
                <circle
                  r={NODE_RADIUS + (isSelected || isConnectSource ? 12 : 6)}
                  fill={platform.glow}
                  fillOpacity={isSelected || isConnectSource ? 0.35 : 0.14}
                />

                {/* Main Orb Body */}
                <circle
                  r={NODE_RADIUS}
                  fill="#0F172A"
                  stroke={isSelected || isConnectSource ? '#FFFFFF' : platform.color}
                  strokeWidth={isSelected || isConnectSource ? 2.5 : 1.8}
                />

                {/* Quality Score Progress Ring */}
                <circle
                  r={NODE_RADIUS - 3}
                  fill="none"
                  stroke="rgba(148, 163, 184, 0.16)"
                  strokeWidth={3}
                />
                <circle
                  r={NODE_RADIUS - 3}
                  fill="none"
                  stroke={qualityStrokeColor(node.qualityScore)}
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={scoreDash}
                  transform="rotate(-90)"
                />

                {/* Platform Short Code */}
                <text
                  y={-4}
                  textAnchor="middle"
                  fill={platform.color}
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {platform.short}
                </text>

                {/* Quality Score */}
                <text
                  y={13}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize="13"
                  fontWeight="700"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {node.qualityScore}
                </text>

                {/* PUKÖ Pill Badge (Top-Right) */}
                <g transform={`translate(${NODE_RADIUS - 7}, ${-NODE_RADIUS + 7})`}>
                  <circle r={11} fill="#0B0F19" stroke={pdca.color} strokeWidth={1.6} />
                  <text
                    y={3.5}
                    textAnchor="middle"
                    fill={pdca.color}
                    fontSize="10"
                    fontWeight="700"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {node.pdca}
                  </text>
                </g>

                {/* Status Dot (Top-Left) */}
                <circle
                  cx={-NODE_RADIUS + 8}
                  cy={-NODE_RADIUS + 8}
                  r={5.5}
                  fill={status.color}
                  stroke="#0B0F19"
                  strokeWidth={2}
                />

                {/* Project Title Label Below Node */}
                <g transform={`translate(0, ${NODE_RADIUS + 18})`}>
                  <rect
                    x={-Math.min(92, Math.max(54, node.name.length * 3.6 + 12))}
                    y={-11}
                    width={Math.min(184, Math.max(108, node.name.length * 7.2 + 24))}
                    height={22}
                    rx={8}
                    fill="rgba(15, 23, 42, 0.9)"
                    stroke={isSelected ? platform.color : 'rgba(51, 65, 85, 0.8)'}
                    strokeWidth={1}
                  />
                  <text
                    y={3.5}
                    textAnchor="middle"
                    fill="#F1F5F9"
                    fontSize="11"
                    fontWeight="500"
                    fontFamily="Inter, sans-serif"
                  >
                    {node.name.length > 24
                      ? `${node.name.slice(0, 23)}…`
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
        className="absolute bottom-4 left-4 z-10 flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/90 p-1.5 shadow-xl backdrop-blur-md"
      >
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
          title="Yakınlaştır"
          className="rounded-lg p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          <Plus className="h-4 w-4" />
        </button>
        <span className="min-w-[44px] text-center font-mono text-xs text-slate-400">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.15).toFixed(2))))}
          title="Uzaklaştır"
          className="rounded-lg p-2 text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          <Minus className="h-4 w-4" />
        </button>
        <div className="mx-1 h-4 w-px bg-slate-800" />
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
          title="Örümcek Ağı Izgarasını Göster/Gizle"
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
          onClick={onAutoLayout}
          title="Kalite Puanına Göre Örümcek Ağına Diz"
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
        >
          <Compass className="h-3.5 w-3.5 text-cyan-400" />
          <span className="hidden sm:inline">Ağa Diz</span>
        </button>
        <button
          type="button"
          onClick={onToggleConnectMode}
          title="İki Proje Arasında Bağ Kur"
          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
            connectMode
              ? 'bg-indigo-600 text-white'
              : 'text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Link2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Bağ Kur</span>
        </button>
      </div>

      {/* Bottom-Right Subtle Legend */}
      <div
        data-canvas-ui
        className="pointer-events-none absolute bottom-4 right-4 hidden items-center gap-3 rounded-xl border border-slate-800/80 bg-slate-950/80 px-3 py-2 text-[11px] text-slate-400 backdrop-blur-md lg:flex"
      >
        <span className="inline-flex items-center gap-1">
          <Sparkles className="h-3 w-3 text-indigo-400" />
          Düğümleri sürükleyin • Detay için tıklayın
        </span>
      </div>
    </div>
  );
};
