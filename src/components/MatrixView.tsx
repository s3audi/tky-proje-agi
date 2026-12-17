import React from 'react';
import { ExternalLink, Link2 } from 'lucide-react';
import { ProjectEdge, ProjectNode } from '../types';
import {
  PDCA_META,
  PLATFORM_LIST,
  PLATFORMS,
  STATUS_META,
} from '../data/platforms';

interface MatrixViewProps {
  nodes: ProjectNode[];
  edges: ProjectEdge[];
  selectedNodeId: string | null;
  onSelectNode: (id: string) => void;
}

export const MatrixView: React.FC<MatrixViewProps> = ({
  nodes,
  edges,
  selectedNodeId,
  onSelectNode,
}) => {
  const avgScore =
    nodes.length > 0
      ? Math.round(
          nodes.reduce((acc, n) => acc + n.qualityScore, 0) / nodes.length
        )
      : 0;

  return (
    <div className="h-full w-full overflow-y-auto bg-[#080C14] p-5">
      {/* Platform Distribution Cards */}
      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
        {PLATFORM_LIST.slice(0, 7).map((p) => {
          const items = nodes.filter((n) => n.platform === p.id);
          const pAvg =
            items.length > 0
              ? Math.round(
                  items.reduce((a, b) => a + b.qualityScore, 0) / items.length
                )
              : 0;
          return (
            <div
              key={p.id}
              className="rounded-xl border border-slate-800/90 bg-slate-950/80 p-3"
            >
              <div className="flex items-center justify-between">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: p.color }}
                />
                <span className="font-mono text-xs text-slate-400">
                  {items.length} proje
                </span>
              </div>
              <div className="mt-2 truncate text-xs font-semibold text-white">
                {p.label}
              </div>
              <div className="mt-1 font-mono text-[11px] text-slate-400">
                Ort. TKY: <span className="text-slate-200">{pAvg}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Main TKY Matrix Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/90">
        <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-white">
              TKY Proje Matrisi
            </h3>
            <p className="text-xs text-slate-400">
              Toplam {nodes.length} proje • Ortalama Kalite Puanı: {avgScore}/100
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-800 bg-slate-900/60 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Proje</th>
                <th className="px-4 py-3">Platform</th>
                <th className="px-4 py-3">Durum</th>
                <th className="px-4 py-3">PUKÖ</th>
                <th className="px-4 py-3">TKY Puanı</th>
                <th className="px-4 py-3">Bağlar</th>
                <th className="px-4 py-3 text-right">Bağlantı</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {nodes.map((node) => {
                const platform = PLATFORMS[node.platform];
                const pdca = PDCA_META[node.pdca];
                const status = STATUS_META[node.status];
                const edgeCount = edges.filter(
                  (e) => e.sourceId === node.id || e.targetId === node.id
                ).length;
                const active = selectedNodeId === node.id;

                return (
                  <tr
                    key={node.id}
                    onClick={() => onSelectNode(node.id)}
                    className={`cursor-pointer transition ${
                      active
                        ? 'bg-indigo-500/15'
                        : 'hover:bg-slate-900/70'
                    }`}
                  >
                    <td className="px-4 py-3">
                      <div className="font-medium text-white">{node.name}</div>
                      <div className="mt-0.5 max-w-xs truncate text-[11px] text-slate-400">
                        {node.description || '—'}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 font-medium"
                        style={{
                          backgroundColor: platform.badgeBg,
                          color: platform.color,
                        }}
                      >
                        <span
                          className="h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: platform.color }}
                        />
                        {platform.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="rounded-md px-2 py-0.5 font-medium"
                        style={{
                          backgroundColor: status.bg,
                          color: status.color,
                        }}
                      >
                        {status.label}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className="inline-flex items-center gap-1 font-mono font-semibold"
                        style={{ color: pdca.color }}
                      >
                        {node.pdca} • {pdca.name}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${node.qualityScore}%`,
                              backgroundColor:
                                node.qualityScore >= 80
                                  ? '#34D399'
                                  : node.qualityScore >= 55
                                  ? '#FBBF24'
                                  : '#F87171',
                            }}
                          />
                        </div>
                        <span className="font-mono font-semibold text-slate-200">
                          {node.qualityScore}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center gap-1 font-mono text-slate-300">
                        <Link2 className="h-3 w-3 text-slate-500" />
                        {edgeCount}
                      </span>
                    </td>
                    <td
                      className="px-4 py-3 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {node.url ? (
                        <a
                          href={node.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-md border border-slate-700 px-2 py-1 text-[11px] text-slate-300 hover:border-indigo-500 hover:text-white"
                        >
                          Aç <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-slate-600">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
