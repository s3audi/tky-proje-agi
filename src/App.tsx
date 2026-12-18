import React, { useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import {
  Download,
  LogOut,
  Network,
  Plus,
  RotateCcw,
  Search,
  Table2,
  Upload,
} from 'lucide-react';
import {
  AuthUser,
  PdcaPhase,
  PlatformHubPosition,
  PlatformType,
  ProjectEdge,
  ProjectNode,
  RelationType,
  TkyWorkspaceData,
} from './types';
import {
  INITIAL_EDGES,
  INITIAL_NODES,
  PDCA_META,
  PLATFORM_LIST,
  PLATFORMS,
  RELATION_META,
} from './data/platforms';
import {
  loadSavedUser,
  loadWorkspace,
  saveUser,
  saveWorkspace,
} from './utils/auth';
import {
  computeMindmapLayout,
  computeNewChildPosition,
  getDefaultHubPositions,
} from './utils/mindmapLayout';
import { auth } from './firebase';
import { LoginScreen } from './components/LoginScreen';
import { SpiderWebCanvas } from './components/SpiderWebCanvas';
import { InspectorPanel } from './components/InspectorPanel';
import { PlatformInspectorPanel } from './components/PlatformInspectorPanel';
import { MatrixView } from './components/MatrixView';
import { NewProjectModal } from './components/NewProjectModal';

export default function App() {
  const [user, setUser] = useState<AuthUser | null>(() => loadSavedUser());
  const [nodes, setNodes] = useState<ProjectNode[]>([]);
  const [edges, setEdges] = useState<ProjectEdge[]>([]);
  const [hubPositions, setHubPositions] = useState<
    Record<PlatformType, PlatformHubPosition>
  >(() => getDefaultHubPositions());

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedPlatformHub, setSelectedPlatformHub] =
    useState<PlatformType | null>(null);
  const [viewMode, setViewMode] = useState<'web' | 'matrix'>('web');

  // Filters
  const [search, setSearch] = useState('');
  const [platformFilter, setPlatformFilter] = useState<PlatformType | 'all'>('all');
  const [pdcaFilter, setPdcaFilter] = useState<PdcaPhase | 'all'>('all');

  // Interactive Modes
  const [connectMode, setConnectMode] = useState(false);
  const [connectSourceId, setConnectSourceId] = useState<string | null>(null);
  const [newModalPlatform, setNewModalPlatform] = useState<PlatformType | null>(
    null
  );
  const [toast, setToast] = useState<string | null>(null);

  const importInputRef = useRef<HTMLInputElement | null>(null);
  const hydratedRef = useRef(false);

  const notify = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 2800);
  };

  // Sync Firebase Google Sign-In state
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      if (fbUser) {
        const mapped: AuthUser = {
          id: fbUser.uid,
          name: fbUser.displayName || fbUser.email?.split('@')[0] || 'Kullanıcı',
          email: fbUser.email || '',
          picture: fbUser.photoURL || undefined,
          mode: 'google',
        };
        saveUser(mapped);
        setUser(mapped);
      }
    });
    return () => unsub();
  }, []);

  // Load workspace when user logs in
  useEffect(() => {
    if (!user) {
      hydratedRef.current = false;
      return;
    }
    const ws = loadWorkspace(user.id);
    setNodes(ws.nodes);
    setEdges(ws.edges);
    setHubPositions({
      ...getDefaultHubPositions(),
      ...(ws.hubPositions ?? {}),
    });
    setSelectedNodeId(null);
    setSelectedPlatformHub(null);
    hydratedRef.current = true;
  }, [user]);

  // Persist workspace changes
  useEffect(() => {
    if (!user || !hydratedRef.current) return;
    saveWorkspace(user.id, { nodes, edges, hubPositions, version: 2 });
  }, [user, nodes, edges, hubPositions]);

  const handleLogin = (loggedInUser: AuthUser) => {
    saveUser(loggedInUser);
    setUser(loggedInUser);
  };

  const handleLogout = async () => {
    if (user?.mode === 'google') {
      try {
        await signOut(auth);
      } catch {
        // ignore signOut errors
      }
    }
    saveUser(null);
    setUser(null);
    setSelectedNodeId(null);
    setSelectedPlatformHub(null);
    setConnectMode(false);
    setConnectSourceId(null);
  };

  const matchingNodes = useMemo(() => {
    const q = search.trim().toLowerCase();
    return nodes.filter((n) => {
      if (platformFilter !== 'all' && n.platform !== platformFilter) return false;
      if (pdcaFilter !== 'all' && n.pdca !== pdcaFilter) return false;
      if (!q) return true;
      return (
        n.name.toLowerCase().includes(q) ||
        n.description.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [nodes, search, platformFilter, pdcaFilter]);

  const matchingIds = useMemo(
    () => new Set(matchingNodes.map((n) => n.id)),
    [matchingNodes]
  );

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedNodeId) ?? null,
    [nodes, selectedNodeId]
  );

  const avgQuality = useMemo(() => {
    if (nodes.length === 0) return 0;
    return Math.round(
      nodes.reduce((sum, n) => sum + n.qualityScore, 0) / nodes.length
    );
  }, [nodes]);

  const liveCount = useMemo(
    () => nodes.filter((n) => n.status === 'canli').length,
    [nodes]
  );

  const handleMoveNode = (id: string, x: number, y: number) => {
    setNodes((prev) => prev.map((n) => (n.id === id ? { ...n, x, y } : n)));
  };

  const handleMoveHub = (platform: PlatformType, x: number, y: number) => {
    setHubPositions((prev) => ({
      ...prev,
      [platform]: { x, y },
    }));
  };

  const handleUpdateNode = (updated: ProjectNode) => {
    setNodes((prev) => {
      const existing = prev.find((n) => n.id === updated.id);
      // If the user switched the project's primary platform, move it smoothly under the new platform hub
      if (existing && existing.platform !== updated.platform) {
        const hubPos = hubPositions[updated.platform] ?? { x: 0, y: 195 };
        const newPos = computeNewChildPosition(
          updated.platform,
          prev.filter((n) => n.id !== updated.id),
          hubPos
        );
        return prev.map((n) =>
          n.id === updated.id ? { ...updated, x: newPos.x, y: newPos.y } : n
        );
      }
      return prev.map((n) => (n.id === updated.id ? updated : n));
    });
  };

  const handleDeleteNode = (id: string) => {
    setNodes((prev) => prev.filter((n) => n.id !== id));
    setEdges((prev) =>
      prev.filter((e) => e.sourceId !== id && e.targetId !== id)
    );
    if (selectedNodeId === id) setSelectedNodeId(null);
    notify('Proje dalı ağdan kaldırıldı.');
  };

  const handleCreateNode = (
    node: ProjectNode,
    crossLinkTargetId?: string,
    relation: RelationType = 'tasarim-kod'
  ) => {
    setNodes((prev) => [...prev, node]);
    if (crossLinkTargetId) {
      const newEdge: ProjectEdge = {
        id: `edge-${Date.now()}`,
        sourceId: node.id,
        targetId: crossLinkTargetId,
        relation,
        label: RELATION_META[relation].label,
      };
      setEdges((prev) => [...prev, newEdge]);
    }
    setSelectedPlatformHub(null);
    setSelectedNodeId(node.id);
    notify(
      `"${node.name}", ${PLATFORMS[node.platform].label} dalı olarak eklendi.`
    );
  };

  const handleAddEdge = (
    sourceId: string,
    targetId: string,
    relation: RelationType,
    label: string
  ) => {
    if (sourceId === targetId) return;
    const exists = edges.some(
      (e) =>
        (e.sourceId === sourceId && e.targetId === targetId) ||
        (e.sourceId === targetId && e.targetId === sourceId)
    );
    if (exists) {
      notify('Bu iki düğüm arasında zaten bir çapraz bağ bulunuyor.');
      return;
    }
    setEdges((prev) => [
      ...prev,
      {
        id: `edge-${Date.now()}`,
        sourceId,
        targetId,
        relation,
        label,
      },
    ]);
    notify('2. çapraz bağlantı oluşturuldu.');
  };

  const handleDeleteEdge = (edgeId: string) => {
    setEdges((prev) => prev.filter((e) => e.id !== edgeId));
    notify('Çapraz bağlantı silindi.');
  };

  const handleConnectClick = (entityId: string) => {
    if (!connectSourceId) {
      setConnectSourceId(entityId);
      return;
    }
    if (connectSourceId === entityId) {
      setConnectSourceId(null);
      return;
    }
    handleAddEdge(
      connectSourceId,
      entityId,
      'bagimlilik',
      RELATION_META.bagimlilik.label
    );
    setConnectSourceId(null);
    setConnectMode(false);
  };

  const handleAutoLayout = () => {
    const laidOut = computeMindmapLayout(nodes);
    setHubPositions(laidOut.hubPositions);
    setNodes(laidOut.nodes);
    notify('Tüm platform dalları ve projeler Mindmap düzenine dizildi.');
  };

  const handleExportJson = () => {
    const payload: TkyWorkspaceData = {
      nodes,
      edges,
      hubPositions,
      version: 2,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tky-mindmap-agi-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify('TKY Mindmap ağı JSON olarak indirildi.');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as TkyWorkspaceData;
        if (!Array.isArray(parsed.nodes) || !Array.isArray(parsed.edges)) {
          notify('Geçersiz TKY JSON dosyası.');
          return;
        }
        if (parsed.hubPositions) {
          setNodes(parsed.nodes);
          setHubPositions({
            ...getDefaultHubPositions(),
            ...parsed.hubPositions,
          });
        } else {
          const laidOut = computeMindmapLayout(parsed.nodes);
          setNodes(laidOut.nodes);
          setHubPositions(laidOut.hubPositions);
        }
        setEdges(parsed.edges);
        setSelectedNodeId(null);
        setSelectedPlatformHub(null);
        notify(`${parsed.nodes.length} proje dalı içe aktarıldı.`);
      } catch {
        notify('JSON dosyası okunamadı.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleResetDemo = () => {
    const laidOut = computeMindmapLayout(INITIAL_NODES);
    setNodes(laidOut.nodes);
    setHubPositions(laidOut.hubPositions);
    setEdges(INITIAL_EDGES);
    setSelectedNodeId(null);
    setSelectedPlatformHub(null);
    notify('Örnek TKY Mindmap ağı geri yüklendi.');
  };

  if (!user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  return (
    <div className="flex h-full w-full flex-col bg-[#080C14] text-slate-100">
      {/* Top Navigation Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 bg-slate-950/90 px-4 py-2.5 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15">
            <Network className="h-5 w-5 text-indigo-300" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-tight text-white">
                TKY Örümcek Ağı
              </h1>
              <span className="hidden rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold text-emerald-300 sm:inline-block">
                Ort. {avgQuality}/100
              </span>
            </div>
            <p className="text-[11px] text-slate-400">
              {nodes.length} proje dalı • {edges.length} çapraz bağ • {liveCount}{' '}
              canlı
            </p>
          </div>
        </div>

        {/* Center View Switcher + Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-slate-800 bg-slate-900/90 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setViewMode('web')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium transition ${
                viewMode === 'web'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Network className="h-3.5 w-3.5" />
              Mindmap Ağı
            </button>
            <button
              type="button"
              onClick={() => setViewMode('matrix')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 font-medium transition ${
                viewMode === 'matrix'
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Table2 className="h-3.5 w-3.5" />
              TKY Matris
            </button>
          </div>

          <button
            type="button"
            onClick={() =>
              setNewModalPlatform(selectedPlatformHub ?? 'figma')
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm shadow-indigo-600/30 transition hover:bg-indigo-500"
          >
            <Plus className="h-3.5 w-3.5" />
            Yeni Proje
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            title="JSON Dışa Aktar"
            className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-300 transition hover:border-slate-700 hover:text-white"
          >
            <Download className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            title="JSON İçe Aktar"
            className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-300 transition hover:border-slate-700 hover:text-white"
          >
            <Upload className="h-3.5 w-3.5" />
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportJson}
            className="hidden"
          />

          <button
            type="button"
            onClick={handleResetDemo}
            title="Örnek Ağı Sıfırla"
            className="rounded-lg border border-slate-800 bg-slate-900 p-2 text-slate-300 transition hover:border-slate-700 hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          {/* User Pill */}
          <div className="ml-1 flex items-center gap-2 rounded-full border border-slate-800 bg-slate-900/90 py-1 pl-1.5 pr-2.5">
            {user.picture ? (
              <img
                src={user.picture}
                alt={user.name}
                className="h-6 w-6 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                {user.name.slice(0, 1).toUpperCase()}
              </div>
            )}
            <span className="hidden max-w-[110px] truncate text-xs text-slate-200 md:inline">
              {user.name}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              title="Çıkış Yap"
              className="text-slate-400 hover:text-rose-400"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800/80 bg-slate-950/60 px-4 py-2 text-xs">
        <div className="relative min-w-[180px] max-w-xs flex-1">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Proje, etiket veya açıklama ara..."
            className="w-full rounded-lg border border-slate-800 bg-slate-900/90 py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {/* Platform Filter Pills */}
        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() => setPlatformFilter('all')}
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
              platformFilter === 'all'
                ? 'bg-slate-200 text-slate-950'
                : 'border border-slate-800 bg-slate-900 text-slate-400 hover:text-white'
            }`}
          >
            Tümü
          </button>
          {PLATFORM_LIST.slice(0, 7).map((p) => {
            const active = platformFilter === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() =>
                  setPlatformFilter((curr) => (curr === p.id ? 'all' : p.id))
                }
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                  active
                    ? 'border-white/40 bg-slate-800 text-white'
                    : 'border-slate-800/90 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: p.color }}
                />
                {p.label}
              </button>
            );
          })}
        </div>

        {/* PUKÖ Filter */}
        <div className="ml-auto flex items-center gap-1">
          {(['P', 'U', 'K', 'O'] as PdcaPhase[]).map((phase) => {
            const active = pdcaFilter === phase;
            const meta = PDCA_META[phase];
            return (
              <button
                key={phase}
                type="button"
                title={meta.full}
                onClick={() =>
                  setPdcaFilter((curr) => (curr === phase ? 'all' : phase))
                }
                className={`rounded-md border px-2 py-1 font-mono text-[11px] font-bold transition ${
                  active
                    ? 'border-indigo-400 bg-indigo-500/20 text-white'
                    : 'border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
                style={{ color: active ? meta.color : undefined }}
              >
                {phase}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Content Area */}
      <main className="relative flex min-h-0 flex-1 overflow-hidden">
        <div className="min-w-0 flex-1">
          {viewMode === 'web' ? (
            <SpiderWebCanvas
              nodes={nodes}
              edges={edges}
              hubPositions={hubPositions}
              selectedNodeId={selectedNodeId}
              selectedPlatformHub={selectedPlatformHub}
              matchingIds={matchingIds}
              connectMode={connectMode}
              connectSourceId={connectSourceId}
              onSelectNode={(id) => {
                setSelectedNodeId(id);
                if (id) setSelectedPlatformHub(null);
              }}
              onSelectPlatformHub={(p) => {
                setSelectedPlatformHub(p);
                if (p) setSelectedNodeId(null);
              }}
              onQuickAddProject={(p) => setNewModalPlatform(p)}
              onMoveNode={handleMoveNode}
              onMoveHub={handleMoveHub}
              onConnectClick={handleConnectClick}
              onToggleConnectMode={() => {
                setConnectMode((v) => !v);
                setConnectSourceId(null);
              }}
              onAutoLayout={handleAutoLayout}
            />
          ) : (
            <MatrixView
              nodes={matchingNodes}
              edges={edges}
              selectedNodeId={selectedNodeId}
              onSelectNode={(id) => {
                setSelectedPlatformHub(null);
                setSelectedNodeId(id);
              }}
            />
          )}
        </div>

        {selectedNode && (
          <InspectorPanel
            node={selectedNode}
            allNodes={nodes}
            edges={edges}
            onClose={() => setSelectedNodeId(null)}
            onUpdateNode={handleUpdateNode}
            onDeleteNode={handleDeleteNode}
            onAddEdge={handleAddEdge}
            onDeleteEdge={handleDeleteEdge}
          />
        )}

        {!selectedNode && selectedPlatformHub && (
          <PlatformInspectorPanel
            platform={selectedPlatformHub}
            nodes={nodes}
            onClose={() => setSelectedPlatformHub(null)}
            onAddProject={(p) => setNewModalPlatform(p)}
            onSelectProject={(id) => {
              setSelectedPlatformHub(null);
              setSelectedNodeId(id);
            }}
          />
        )}
      </main>

      {/* New Project Modal */}
      {newModalPlatform && (
        <NewProjectModal
          existingNodes={nodes}
          hubPositions={hubPositions}
          defaultPlatform={newModalPlatform}
          onClose={() => setNewModalPlatform(null)}
          onCreate={handleCreateNode}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="pointer-events-none fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-full border border-indigo-500/40 bg-slate-900/95 px-4 py-2 text-xs font-medium text-indigo-100 shadow-xl backdrop-blur-md">
          {toast}
        </div>
      )}
    </div>
  );
}
