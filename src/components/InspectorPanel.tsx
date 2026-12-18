import React, { useState } from 'react';
import {
  CheckSquare,
  ExternalLink,
  GitBranch,
  Link2,
  Plus,
  RefreshCw,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import {
  PdcaPhase,
  PlatformType,
  ProjectEdge,
  ProjectNode,
  ProjectStatus,
  RelationType,
} from '../types';
import {
  PDCA_META,
  PLATFORM_LIST,
  PLATFORMS,
  RELATION_META,
  STATUS_META,
} from '../data/platforms';

interface InspectorPanelProps {
  node: ProjectNode;
  allNodes: ProjectNode[];
  edges: ProjectEdge[];
  onClose: () => void;
  onUpdateNode: (updated: ProjectNode) => void;
  onDeleteNode: (id: string) => void;
  onAddEdge: (
    sourceId: string,
    targetId: string,
    relation: RelationType,
    label: string
  ) => void;
  onDeleteEdge: (edgeId: string) => void;
}

type InspectorTab = 'genel' | 'puko' | 'kontrol' | 'baglar';

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  node,
  allNodes,
  edges,
  onClose,
  onUpdateNode,
  onDeleteNode,
  onAddEdge,
  onDeleteEdge,
}) => {
  const [tab, setTab] = useState<InspectorTab>('genel');
  const [newCheckText, setNewCheckText] = useState('');
  const [targetNodeId, setTargetNodeId] = useState('');
  const [relationType, setRelationType] = useState<RelationType>('bagimlilik');
  const [relationLabel, setRelationLabel] = useState('');

  const platform = PLATFORMS[node.platform];
  const relatedEdges = edges.filter(
    (e) => e.sourceId === node.id || e.targetId === node.id
  );
  const otherNodes = allNodes.filter((n) => n.id !== node.id);

  const patch = (partial: Partial<ProjectNode>) => {
    onUpdateNode({
      ...node,
      ...partial,
      updatedAt: new Date().toISOString().slice(0, 10),
    });
  };

  const handleAddChecklist = (e: React.FormEvent) => {
    e.preventDefault();
    const text = newCheckText.trim();
    if (!text) return;
    const nextList = [
      ...node.checklist,
      { id: `chk-${Date.now()}`, text, done: false },
    ];
    patch({ checklist: nextList });
    setNewCheckText('');
  };

  const toggleChecklist = (id: string) => {
    const nextList = node.checklist.map((item) =>
      item.id === id ? { ...item, done: !item.done } : item
    );
    patch({ checklist: nextList });
  };

  const deleteChecklist = (id: string) => {
    patch({ checklist: node.checklist.filter((item) => item.id !== id) });
  };

  const syncScoreFromChecklist = () => {
    if (node.checklist.length === 0) return;
    const doneCount = node.checklist.filter((i) => i.done).length;
    const pct = Math.round((doneCount / node.checklist.length) * 100);
    patch({ qualityScore: pct });
  };

  const handleCreateEdge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetNodeId) return;
    onAddEdge(
      node.id,
      targetNodeId,
      relationType,
      relationLabel.trim() || RELATION_META[relationType].label
    );
    setTargetNodeId('');
    setRelationLabel('');
  };

  const doneCount = node.checklist.filter((c) => c.done).length;

  return (
    <aside className="flex h-full w-full flex-col border-l border-slate-800 bg-slate-950/95 backdrop-blur-xl sm:w-[390px]">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-slate-800/90 px-4 py-3.5">
        <div className="min-w-0">
          <div className="mb-1 flex items-center gap-2">
            <span
              className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold"
              style={{
                backgroundColor: platform.badgeBg,
                color: platform.color,
              }}
            >
              {platform.label}
            </span>
            <span
              className="rounded-md px-2 py-0.5 text-[10px] font-semibold"
              style={{
                backgroundColor: STATUS_META[node.status].bg,
                color: STATUS_META[node.status].color,
              }}
            >
              {STATUS_META[node.status].label}
            </span>
          </div>
          <h2 className="truncate text-base font-semibold text-white">
            {node.name}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-4 border-b border-slate-800/80 px-2 pt-1 text-xs">
        {(
          [
            { id: 'genel', label: 'Genel' },
            { id: 'puko', label: 'PUKÖ' },
            { id: 'kontrol', label: `Kontrol (${doneCount}/${node.checklist.length})` },
            { id: 'baglar', label: `Bağlar (${relatedEdges.length})` },
          ] as { id: InspectorTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`border-b-2 px-1 py-2.5 text-center font-medium transition ${
              tab === t.id
                ? 'border-indigo-400 text-white'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4">
        {tab === 'genel' && (
          <div className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">
                Proje Adı
              </label>
              <input
                type="text"
                value={node.name}
                onChange={(e) => patch({ name: e.target.value })}
                className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-white focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Platform
                </label>
                <select
                  value={node.platform}
                  onChange={(e) =>
                    patch({ platform: e.target.value as PlatformType })
                  }
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                >
                  {PLATFORM_LIST.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-400">
                  Durum
                </label>
                <select
                  value={node.status}
                  onChange={(e) =>
                    patch({ status: e.target.value as ProjectStatus })
                  }
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                >
                  {Object.entries(STATUS_META).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Quality Score Slider */}
            <div className="rounded-xl border border-slate-800/90 bg-slate-900/70 p-3">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-300">
                  TKY Kalite Puanı
                </span>
                <span className="font-mono text-sm font-bold text-emerald-400">
                  {node.qualityScore} / 100
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={node.qualityScore}
                onChange={(e) => patch({ qualityScore: Number(e.target.value) })}
                className="w-full accent-indigo-500"
              />
              {node.checklist.length > 0 && (
                <button
                  type="button"
                  onClick={syncScoreFromChecklist}
                  className="mt-2 inline-flex items-center gap-1 text-[11px] text-indigo-300 hover:text-indigo-200"
                >
                  <RefreshCw className="h-3 w-3" />
                  Kontrol listesinden otomatik hesapla (
                  {Math.round((doneCount / node.checklist.length) * 100)}%)
                </button>
              )}
            </div>

            {/* URLs */}
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">
                Platform / Canlı URL
              </label>
              <div className="flex gap-1.5">
                <input
                  type="url"
                  value={node.url}
                  onChange={(e) => patch({ url: e.target.value })}
                  placeholder="https://..."
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
                {node.url && (
                  <a
                    href={node.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Yeni sekmede aç"
                    className="flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-slate-300 hover:border-indigo-500 hover:text-white"
                  >
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">
                Repo / Kaynak URL
              </label>
              <div className="flex gap-1.5">
                <input
                  type="url"
                  value={node.repoUrl}
                  onChange={(e) => patch({ repoUrl: e.target.value })}
                  placeholder="https://github.com/..."
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                />
                {node.repoUrl && (
                  <a
                    href={node.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Repoyu aç"
                    className="flex items-center justify-center rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-slate-300 hover:border-indigo-500 hover:text-white"
                  >
                    <GitBranch className="h-4 w-4" />
                  </a>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">
                Açıklama
              </label>
              <textarea
                rows={3}
                value={node.description}
                onChange={(e) => patch({ description: e.target.value })}
                className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs leading-relaxed text-slate-200 focus:border-indigo-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">
                Etiketler (virgülle ayırın)
              </label>
              <input
                type="text"
                value={node.tags.join(', ')}
                onChange={(e) =>
                  patch({
                    tags: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="tky, frontend, prompt"
                className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
              />
            </div>
          </div>
        )}

        {tab === 'puko' && (
          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-xs font-medium text-slate-400">
                Aktif PUKÖ (PDCA) Aşaması
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {(['P', 'U', 'K', 'O'] as PdcaPhase[]).map((phase) => {
                  const meta = PDCA_META[phase];
                  const active = node.pdca === phase;
                  return (
                    <button
                      key={phase}
                      type="button"
                      onClick={() => patch({ pdca: phase })}
                      className={`flex flex-col items-center rounded-xl border py-2 text-xs font-semibold transition ${
                        active
                          ? 'border-indigo-400 bg-indigo-500/20 text-white'
                          : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <span
                        className="font-mono text-sm"
                        style={{ color: meta.color }}
                      >
                        {phase}
                      </span>
                      <span className="mt-0.5 text-[10px]">{meta.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {(['P', 'U', 'K', 'O'] as PdcaPhase[]).map((phase) => {
              const meta = PDCA_META[phase];
              return (
                <div key={phase}>
                  <label className="mb-1 flex items-center justify-between text-xs font-medium text-slate-300">
                    <span>
                      <span
                        className="mr-1.5 font-mono font-bold"
                        style={{ color: meta.color }}
                      >
                        {phase}
                      </span>
                      {meta.full}
                    </span>
                  </label>
                  <textarea
                    rows={2}
                    value={node.notes[phase]}
                    onChange={(e) =>
                      patch({
                        notes: { ...node.notes, [phase]: e.target.value },
                      })
                    }
                    placeholder={meta.hint}
                    className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs leading-relaxed text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              );
            })}
          </div>
        )}

        {tab === 'kontrol' && (
          <div className="space-y-3">
            <form onSubmit={handleAddChecklist} className="flex gap-1.5">
              <input
                type="text"
                value={newCheckText}
                onChange={(e) => setNewCheckText(e.target.value)}
                placeholder="Yeni kalite kontrol maddesi..."
                className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                className="flex items-center justify-center rounded-lg bg-indigo-600 px-3 text-white hover:bg-indigo-500"
              >
                <Plus className="h-4 w-4" />
              </button>
            </form>

            {node.checklist.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                Henüz kontrol maddesi eklenmedi.
              </p>
            ) : (
              <div className="space-y-1.5">
                {node.checklist.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/90 bg-slate-900/70 px-3 py-2"
                  >
                    <button
                      type="button"
                      onClick={() => toggleChecklist(item.id)}
                      className="flex flex-1 items-center gap-2 text-left text-xs"
                    >
                      {item.done ? (
                        <CheckSquare className="h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <Square className="h-4 w-4 shrink-0 text-slate-500" />
                      )}
                      <span
                        className={
                          item.done
                            ? 'text-slate-400 line-through'
                            : 'text-slate-200'
                        }
                      >
                        {item.text}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteChecklist(item.id)}
                      className="text-slate-500 hover:text-rose-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'baglar' && (
          <div className="space-y-4">
            {/* Primary Mindmap Parent */}
            <div className="rounded-xl border border-slate-800/90 bg-slate-900/50 p-3">
              <div className="text-[11px] font-medium text-slate-400">
                Ana Mindmap Dalı (Otomatik)
              </div>
              <div className="mt-1 flex items-center gap-2 text-xs font-semibold text-white">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: platform.color }}
                />
                TKY Merkez → {platform.label} → {node.name}
              </div>
            </div>

            <form
              onSubmit={handleCreateEdge}
              className="space-y-2.5 rounded-xl border border-slate-800 bg-slate-900/70 p-3"
            >
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300">
                <Link2 className="h-3.5 w-3.5 text-indigo-400" />
                2. Çapraz Bağlantı Ekle (Diğer Proje / Platform)
              </div>
              <select
                value={targetNodeId}
                onChange={(e) => setTargetNodeId(e.target.value)}
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                <option value="">Hedef proje veya platform seçin...</option>
                <optgroup label="Diğer Platformlar">
                  {PLATFORM_LIST.filter(
                    (p) => p.id !== node.platform && p.id !== 'other'
                  ).map((p) => (
                    <option key={`hub-${p.id}`} value={`hub-${p.id}`}>
                      [Platform] {p.label}
                    </option>
                  ))}
                </optgroup>
                <optgroup label="Diğer Projeler">
                  {otherNodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.name} ({PLATFORMS[n.platform].label})
                    </option>
                  ))}
                </optgroup>
              </select>
              <select
                value={relationType}
                onChange={(e) =>
                  setRelationType(e.target.value as RelationType)
                }
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                {Object.entries(RELATION_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={relationLabel}
                onChange={(e) => setRelationLabel(e.target.value)}
                placeholder="Bağlantı etiketi (örn. Tasarım → Kod, API akışı)"
                className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2.5 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <button
                type="submit"
                disabled={!targetNodeId}
                className="w-full rounded-lg bg-indigo-600 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-40"
              >
                Çapraz Bağlantıyı Oluştur
              </button>
            </form>

            <div className="space-y-2">
              {relatedEdges.length === 0 ? (
                <p className="py-4 text-center text-xs text-slate-500">
                  Henüz 2. çapraz bağlantı eklenmedi.
                </p>
              ) : (
                relatedEdges.map((edge) => {
                  const isOutgoing = edge.sourceId === node.id;
                  const peerId = isOutgoing ? edge.targetId : edge.sourceId;
                  const peer = allNodes.find((n) => n.id === peerId);
                  const peerPlatform = peerId.startsWith('hub-')
                    ? PLATFORMS[peerId.slice(4) as PlatformType]
                    : null;
                  const peerLabel = peer
                    ? peer.name
                    : peerPlatform
                    ? `[Platform] ${peerPlatform.label}`
                    : 'Bilinmeyen';
                  const rel = RELATION_META[edge.relation];
                  return (
                    <div
                      key={edge.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-800 bg-slate-900/70 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs text-white">
                          <span className="font-mono text-indigo-400">
                            {isOutgoing ? '→' : '←'}
                          </span>
                          <span className="truncate font-medium">
                            {peerLabel}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-400">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: rel.color }}
                          />
                          <span>{edge.label || rel.label}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onDeleteEdge(edge.id)}
                        className="rounded p-1 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-slate-800 px-4 py-2.5">
        <span className="font-mono text-[11px] text-slate-500">
          Güncelleme: {node.updatedAt}
        </span>
        <button
          type="button"
          onClick={() => onDeleteNode(node.id)}
          className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-400 transition hover:bg-rose-500/15"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Projeyi Sil
        </button>
      </div>
    </aside>
  );
};
