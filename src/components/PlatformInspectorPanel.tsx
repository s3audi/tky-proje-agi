import React from 'react';
import { ChevronRight, Plus, X } from 'lucide-react';
import { PlatformType, ProjectNode } from '../types';
import { PDCA_META, PLATFORMS, STATUS_META } from '../data/platforms';

interface PlatformInspectorPanelProps {
  platform: PlatformType;
  nodes: ProjectNode[];
  onClose: () => void;
  onAddProject: (platform: PlatformType) => void;
  onSelectProject: (nodeId: string) => void;
}

export const PlatformInspectorPanel: React.FC<PlatformInspectorPanelProps> = ({
  platform,
  nodes,
  onClose,
  onAddProject,
  onSelectProject,
}) => {
  const meta = PLATFORMS[platform];
  const children = nodes.filter((n) => n.platform === platform);
  const avg =
    children.length > 0
      ? Math.round(
          children.reduce((sum, n) => sum + n.qualityScore, 0) / children.length
        )
      : 0;

  return (
    <aside className="flex h-full w-full flex-col border-l border-slate-800 bg-slate-950/95 backdrop-blur-xl sm:w-[360px]">
      <div className="flex items-start justify-between gap-2 border-b border-slate-800/90 px-4 py-3.5">
        <div>
          <span
            className="mb-1 inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 font-mono text-[10px] font-bold"
            style={{ backgroundColor: meta.badgeBg, color: meta.color }}
          >
            PLATFORM DALI • {meta.short}
          </span>
          <h2 className="text-base font-semibold text-white">{meta.label}</h2>
          <p className="mt-0.5 text-xs text-slate-400">{meta.description}</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Platform KPI Strip */}
      <div className="grid grid-cols-2 gap-2.5 border-b border-slate-800/80 p-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="text-[11px] text-slate-400">Bağlı Proje Dalı</div>
          <div className="mt-1 font-mono text-xl font-bold text-white">
            {children.length}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
          <div className="text-[11px] text-slate-400">Ort. TKY Puanı</div>
          <div
            className="mt-1 font-mono text-xl font-bold"
            style={{ color: meta.color }}
          >
            {avg}/100
          </div>
        </div>
      </div>

      {/* Quick Add CTA */}
      <div className="border-b border-slate-800/80 px-4 py-3">
        <button
          type="button"
          onClick={() => onAddProject(platform)}
          className="flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold text-slate-950 transition hover:opacity-90"
          style={{ backgroundColor: meta.color }}
        >
          <Plus className="h-4 w-4" />
          {meta.label} Altına Yeni Proje Dalı Ekle
        </button>
      </div>

      {/* Child Projects List */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Bu Platforma Bağlı Projeler
        </div>
        {children.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-800 py-8 text-center text-xs text-slate-500">
            Henüz bu platform altında proje yok.
            <br />
            Yukarıdaki butonla ilk dalı ekleyin.
          </p>
        ) : (
          <div className="space-y-2">
            {children.map((child) => {
              const status = STATUS_META[child.status];
              const pdca = PDCA_META[child.pdca];
              return (
                <button
                  key={child.id}
                  type="button"
                  onClick={() => onSelectProject(child.id)}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-slate-800/90 bg-slate-900/70 px-3 py-2.5 text-left transition hover:border-indigo-500/50 hover:bg-slate-900"
                >
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-white">
                      {child.name}
                    </div>
                    <div className="mt-1 flex items-center gap-2 text-[10px]">
                      <span
                        className="rounded px-1.5 py-0.5 font-medium"
                        style={{
                          backgroundColor: status.bg,
                          color: status.color,
                        }}
                      >
                        {status.label}
                      </span>
                      <span
                        className="font-mono font-semibold"
                        style={{ color: pdca.color }}
                      >
                        PUKÖ: {child.pdca}
                      </span>
                      <span className="font-mono text-slate-400">
                        {child.qualityScore} puan
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
                </button>
              );
            })}
          </div>
        )}
      </div>
    </aside>
  );
};
