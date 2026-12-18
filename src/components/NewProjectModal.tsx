import React, { useState } from 'react';
import { GitBranch, Plus, X } from 'lucide-react';
import {
  PdcaPhase,
  PlatformHubPosition,
  PlatformType,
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
import { computeNewChildPosition } from '../utils/mindmapLayout';

interface NewProjectModalProps {
  existingNodes: ProjectNode[];
  hubPositions: Record<PlatformType, PlatformHubPosition>;
  defaultPlatform?: PlatformType;
  onClose: () => void;
  onCreate: (
    node: ProjectNode,
    crossLinkTargetId?: string,
    relation?: RelationType
  ) => void;
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({
  existingNodes,
  hubPositions,
  defaultPlatform = 'figma',
  onClose,
  onCreate,
}) => {
  const [name, setName] = useState('');
  const [platform, setPlatform] = useState<PlatformType>(defaultPlatform);
  const [status, setStatus] = useState<ProjectStatus>('aktif');
  const [pdca, setPdca] = useState<PdcaPhase>('P');
  const [qualityScore, setQualityScore] = useState(75);
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  // Optional 2nd cross-link (defaults to empty — user can add later!)
  const [crossLinkTargetId, setCrossLinkTargetId] = useState('');
  const [relation, setRelation] = useState<RelationType>('tasarim-kod');

  const selectedPlatformMeta = PLATFORMS[platform];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const hubPos = hubPositions[platform] ?? { x: 0, y: 195 };
    const pos = computeNewChildPosition(platform, existingNodes, hubPos);

    const newNode: ProjectNode = {
      id: `node-${Date.now()}`,
      name: name.trim(),
      platform,
      status,
      pdca,
      qualityScore,
      url: url.trim(),
      repoUrl: '',
      description: description.trim(),
      tags: [selectedPlatformMeta.label.toLowerCase()],
      notes: { P: '', U: '', K: '', O: '' },
      checklist: [
        {
          id: `chk-${Date.now()}-1`,
          text: 'Temel kalite kriterleri tanımlandı',
          done: true,
        },
        {
          id: `chk-${Date.now()}-2`,
          text: 'Test ve doğrulama tamamlandı',
          done: false,
        },
      ],
      x: pos.x,
      y: pos.y,
      updatedAt: new Date().toISOString().slice(0, 10),
    };

    onCreate(newNode, crossLinkTargetId || undefined, relation);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-950 p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-semibold text-white">
            Yeni Proje Dalı Ekle
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Mindmap Branch Hint */}
          <div
            className="flex items-center gap-2 rounded-xl border px-3 py-2 text-xs"
            style={{
              borderColor: `${selectedPlatformMeta.color}55`,
              backgroundColor: selectedPlatformMeta.badgeBg,
              color: '#F1F5F9',
            }}
          >
            <GitBranch
              className="h-4 w-4 shrink-0"
              style={{ color: selectedPlatformMeta.color }}
            />
            <span>
              Bu proje otomatik olarak{' '}
              <strong style={{ color: selectedPlatformMeta.color }}>
                {selectedPlatformMeta.label}
              </strong>{' '}
              dalı altında açılır. İsterseniz 2. bağlantıları sonradan kurabilirsiniz.
            </span>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">
              Proje Adı *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Örn. Mobil Dashboard Tasarımı"
              className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">
                Ana Platform Dalı
              </label>
              <select
                value={platform}
                onChange={(e) => setPlatform(e.target.value as PlatformType)}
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
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                {Object.entries(STATUS_META).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-400">
                PUKÖ Aşaması
              </label>
              <select
                value={pdca}
                onChange={(e) => setPdca(e.target.value as PdcaPhase)}
                className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
              >
                {Object.values(PDCA_META).map((m) => (
                  <option key={m.code} value={m.code}>
                    {m.code} — {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between text-xs">
              <span className="font-medium text-slate-400">
                Başlangıç TKY Kalite Puanı
              </span>
              <span className="font-mono font-semibold text-emerald-400">
                {qualityScore} / 100
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={qualityScore}
              onChange={(e) => setQualityScore(Number(e.target.value))}
              className="w-full accent-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">
              Platform / Canlı URL
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://..."
              className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-400">
              Kısa Açıklama
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Bu projenin görevi nedir?"
              className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
            />
          </div>

          {existingNodes.length > 0 && (
            <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-slate-800/80 bg-slate-900/50 p-3">
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  2. Çapraz Bağlantı (İsteğe Bağlı)
                </label>
                <select
                  value={crossLinkTargetId}
                  onChange={(e) => setCrossLinkTargetId(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none"
                >
                  <option value="">Yok (sonradan ekle)</option>
                  {existingNodes.map((n) => (
                    <option key={n.id} value={n.id}>
                      {n.name} ({PLATFORMS[n.platform].short})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-medium text-slate-400">
                  Çapraz Bağ Türü
                </label>
                <select
                  value={relation}
                  onChange={(e) => setRelation(e.target.value as RelationType)}
                  disabled={!crossLinkTargetId}
                  className="w-full rounded-lg border border-slate-800 bg-slate-950 px-2 py-1.5 text-xs text-white focus:border-indigo-500 focus:outline-none disabled:opacity-40"
                >
                  {Object.entries(RELATION_META).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-3.5 py-2 text-xs font-medium text-slate-400 hover:text-white"
            >
              İptal
            </button>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" />
              Dalı Ekle
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
