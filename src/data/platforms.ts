import {
  PdcaPhase,
  PlatformType,
  ProjectEdge,
  ProjectNode,
  ProjectStatus,
  RelationType,
} from '../types';

export interface PlatformMeta {
  id: PlatformType;
  label: string;
  short: string;
  color: string;
  glow: string;
  badgeBg: string;
  description: string;
}

export const PLATFORMS: Record<PlatformType, PlatformMeta> = {
  aistudio: {
    id: 'aistudio',
    label: 'AI Studio',
    short: 'AIS',
    color: '#4F8EF7',
    glow: 'rgba(79, 142, 247, 0.45)',
    badgeBg: 'rgba(79, 142, 247, 0.16)',
    description: 'Google AI Studio prompt & prototip projeleri',
  },
  antigravity: {
    id: 'antigravity',
    label: 'Antigravity',
    short: 'AGY',
    color: '#A855F7',
    glow: 'rgba(168, 85, 247, 0.45)',
    badgeBg: 'rgba(168, 85, 247, 0.16)',
    description: 'Antigravity ajan tabanlı tam yığın projeler',
  },
  arena: {
    id: 'arena',
    label: 'Arena.ai',
    short: 'ARN',
    color: '#F59E0B',
    glow: 'rgba(245, 158, 11, 0.45)',
    badgeBg: 'rgba(245, 158, 11, 0.16)',
    description: 'Arena.ai model karşılaştırma ve benchmark deneyleri',
  },
  codex: {
    id: 'codex',
    label: 'Codex',
    short: 'CDX',
    color: '#10B981',
    glow: 'rgba(16, 185, 129, 0.45)',
    badgeBg: 'rgba(16, 185, 129, 0.16)',
    description: 'Codex otonom kod üretim ve refaktör işleri',
  },
  chatgpt: {
    id: 'chatgpt',
    label: 'ChatGPT',
    short: 'GPT',
    color: '#14B8A6',
    glow: 'rgba(20, 184, 166, 0.45)',
    badgeBg: 'rgba(20, 184, 166, 0.16)',
    description: 'ChatGPT canvas, mimari analiz ve içerik akışları',
  },
  figma: {
    id: 'figma',
    label: 'Figma Coding',
    short: 'FIG',
    color: '#EC4899',
    glow: 'rgba(236, 72, 153, 0.45)',
    badgeBg: 'rgba(236, 72, 153, 0.16)',
    description: 'Figma Make / Dev Mode tasarım-kod bileşenleri',
  },
  'static-html': {
    id: 'static-html',
    label: 'Statik HTML',
    short: 'HTM',
    color: '#06B6D4',
    glow: 'rgba(6, 182, 212, 0.45)',
    badgeBg: 'rgba(6, 182, 212, 0.16)',
    description: 'Saf HTML/CSS/JS hızlı vitrin ve araç sayfaları',
  },
  other: {
    id: 'other',
    label: 'Diğer',
    short: 'DGR',
    color: '#94A3B8',
    glow: 'rgba(148, 163, 184, 0.4)',
    badgeBg: 'rgba(148, 163, 184, 0.16)',
    description: 'Diğer platform ve özel servisler',
  },
};

export const PLATFORM_LIST: PlatformMeta[] = Object.values(PLATFORMS);

export const PDCA_META: Record<
  PdcaPhase,
  { code: PdcaPhase; name: string; full: string; color: string; hint: string }
> = {
  P: {
    code: 'P',
    name: 'Planla',
    full: 'Planla (Plan)',
    color: '#60A5FA',
    hint: 'Hedef, kapsam, kalite kriterleri ve başarı ölçütleri',
  },
  U: {
    code: 'U',
    name: 'Uygula',
    full: 'Uygula (Do)',
    color: '#A78BFA',
    hint: 'Geliştirme, prototipleme ve çıktı üretimi',
  },
  K: {
    code: 'K',
    name: 'Kontrol Et',
    full: 'Kontrol Et (Check)',
    color: '#FBBF24',
    hint: 'Test sonuçları, hata denetimi ve performans ölçümü',
  },
  O: {
    code: 'O',
    name: 'Önlem Al',
    full: 'Önlem Al (Act / Kaizen)',
    color: '#34D399',
    hint: 'Sürekli iyileştirme, standardizasyon ve sonraki iterasyon',
  },
};

export const STATUS_META: Record<
  ProjectStatus,
  { label: string; color: string; bg: string }
> = {
  fikir: { label: 'Fikir', color: '#94A3B8', bg: 'rgba(148,163,184,0.16)' },
  aktif: { label: 'Aktif', color: '#60A5FA', bg: 'rgba(96,165,250,0.16)' },
  test: { label: 'Testte', color: '#FBBF24', bg: 'rgba(251,191,36,0.16)' },
  canli: { label: 'Canlıda', color: '#34D399', bg: 'rgba(52,211,153,0.16)' },
  arsiv: { label: 'Arşiv', color: '#64748B', bg: 'rgba(100,116,139,0.16)' },
};

export const RELATION_META: Record<
  RelationType,
  { label: string; color: string }
> = {
  'tasarim-kod': { label: 'Tasarım → Kod', color: '#EC4899' },
  'prompt-akisi': { label: 'Prompt / Model Akışı', color: '#4F8EF7' },
  'api-veri': { label: 'API / Veri Bağlantısı', color: '#10B981' },
  'kalite-revizyon': { label: 'Kalite Revizyonu', color: '#F59E0B' },
  bagimlilik: { label: 'Bağımlılık', color: '#A855F7' },
};

export const INITIAL_NODES: ProjectNode[] = [
  {
    id: 'node-tky-hub',
    name: 'TKY Merkez Orkestratör',
    platform: 'antigravity',
    status: 'canli',
    pdca: 'O',
    qualityScore: 94,
    url: 'https://tky-proje-agi.pages.dev',
    repoUrl: '',
    description:
      'Tüm yapay zeka ve statik projelerin kalite metriklerini, PUKÖ döngülerini ve bağımlılıklarını tek ağda birleştiren çekirdek kontrol merkezi.',
    tags: ['çekirdek', 'tky', 'cloudflare'],
    notes: {
      P: '7 farklı platformdaki projeleri tek grafikte yönetmek.',
      U: 'Örümcek ağı arayüzü, PUKÖ takip paneli ve Google girişi kuruldu.',
      K: 'Cloudflare Pages üzerinde hız ve mobil uyumluluk test edildi.',
      O: 'Her yeni proje eklendiğinde otomatik kalite kontrol şablonu uygulanıyor.',
    },
    checklist: [
      { id: 'c1', text: 'Google ile Bağlan akışı doğrulandı', done: true },
      { id: 'c2', text: 'Örümcek ağı sürükle-bırak testi', done: true },
      { id: 'c3', text: 'JSON dışa/içe aktarım yedekleme testi', done: true },
    ],
    x: 0,
    y: 0,
    updatedAt: '2026-12-16',
  },
  {
    id: 'node-aistudio',
    name: 'Kalite Analiz Prompt Motoru',
    platform: 'aistudio',
    status: 'canli',
    pdca: 'K',
    qualityScore: 86,
    url: 'https://aistudio.google.com',
    repoUrl: '',
    description:
      'Proje çıktıları için otomatik TKY puanlama ve hata analizi üreten yapılandırılmış Gemini prompt şablonları.',
    tags: ['gemini', 'prompt', 'analiz'],
    notes: {
      P: 'Tutarlı JSON çıktı veren kalite değerlendirme promptu.',
      U: 'System instruction ve örnek veri seti tanımlandı.',
      K: '15 farklı proje senaryosunda doğruluk oranı %91 ölçüldü.',
      O: 'Düşük puanlı düğümler için iyileştirme önerisi alanı eklenecek.',
    },
    checklist: [
      { id: 'c4', text: 'JSON şema tutarlılığı doğrulandı', done: true },
      { id: 'c5', text: 'Türkçe TKY terminolojisi kontrolü', done: true },
      { id: 'c6', text: 'Token maliyet optimizasyonu', done: false },
    ],
    x: -245,
    y: -155,
    updatedAt: '2026-12-15',
  },
  {
    id: 'node-figma',
    name: 'TKY Tasarım Sistemi',
    platform: 'figma',
    status: 'canli',
    pdca: 'O',
    qualityScore: 90,
    url: 'https://www.figma.com',
    repoUrl: '',
    description:
      'Örümcek ağı düğümleri, durum rozetleri, karanlık tema renk paleti ve bileşen kütüphanesi.',
    tags: ['ui-kit', 'design-system', 'tokens'],
    notes: {
      P: 'Yüksek kontrastlı, sade ve okunabilir koyu arayüz dili.',
      U: 'Platform renk kodları ve düğüm kartı varyantları çizildi.',
      K: 'WCAG AA kontrast oranları tüm rozetlerde doğrulandı.',
      O: 'Yeni platform eklendiğinde tek token ile tema güncellenebiliyor.',
    },
    checklist: [
      { id: 'c7', text: 'Renk tokenları tanımlandı', done: true },
      { id: 'c8', text: 'Mobil kırılım ekranları hazır', done: true },
    ],
    x: 245,
    y: -150,
    updatedAt: '2026-12-14',
  },
  {
    id: 'node-codex',
    name: 'Otomatik Test & CI İşçisi',
    platform: 'codex',
    status: 'aktif',
    pdca: 'U',
    qualityScore: 76,
    url: 'https://chatgpt.com/codex',
    repoUrl: '',
    description:
      'Projeler arası ortak şema doğrulama, lint ve regresyon testlerini otomatik üreten kod ajanı.',
    tags: ['ci', 'test', 'kalite'],
    notes: {
      P: 'Her push öncesi kırılan bağlantıları yakalamak.',
      U: 'TypeScript tip kontrol ve şema doğrulayıcı yazıldı.',
      K: 'Edge-case senaryoları henüz tamamlanmadı.',
      O: 'Başarısız testlerde otomatik PR yorumu eklenecek.',
    },
    checklist: [
      { id: 'c9', text: 'Tip güvenliği kontrolü', done: true },
      { id: 'c10', text: 'Birim test kapsamı > %80', done: false },
    ],
    x: 270,
    y: 120,
    updatedAt: '2026-12-15',
  },
  {
    id: 'node-arena',
    name: 'Model Benchmark Karşılaştırma',
    platform: 'arena',
    status: 'test',
    pdca: 'K',
    qualityScore: 72,
    url: 'https://lmarena.ai',
    repoUrl: '',
    description:
      'Farklı yapay zeka modellerinin kod ve UI üretim kalitesini kör testle kıyaslayan değerlendirme havuzu.',
    tags: ['benchmark', 'eval', 'kalite'],
    notes: {
      P: 'Hangi görevde hangi modelin en iyi kaliteyi verdiğini ölçmek.',
      U: '10 standart TKY görevi tanımlanıp test edildi.',
      K: 'Sonuçlar skor tablosuna işlendi, 2 görev tekrarlanacak.',
      O: 'Aylık model performans güncelleme rutini kurulacak.',
    },
    checklist: [
      { id: 'c11', text: '10 benchmark promptu hazırlandı', done: true },
      { id: 'c12', text: 'Sonuç raporu merkez ağa bağlandı', done: false },
    ],
    x: -265,
    y: 125,
    updatedAt: '2026-12-13',
  },
  {
    id: 'node-chatgpt',
    name: 'TKY Prosedür & Dokümantasyon',
    platform: 'chatgpt',
    status: 'aktif',
    pdca: 'P',
    qualityScore: 81,
    url: 'https://chatgpt.com',
    repoUrl: '',
    description:
      'ISO 9001 uyumlu PUKÖ şablonları, risk matrisi ve proje teslim kontrol listelerinin üretildiği çalışma alanı.',
    tags: ['dokümantasyon', 'pukö', 'süreç'],
    notes: {
      P: 'Her proje için standart 5 dakikalık kalite kontrol akışı.',
      U: 'Temel PUKÖ soru setleri ve risk puanlama rehberi yazıldı.',
      K: 'Ekip geri bildirimleri toplanıyor.',
      O: 'Gereksiz maddeler sadeleştirilecek.',
    },
    checklist: [
      { id: 'c13', text: 'PUKÖ şablon metinleri hazır', done: true },
      { id: 'c14', text: 'Kısa kullanım kılavuzu', done: true },
    ],
    x: 0,
    y: -260,
    updatedAt: '2026-12-12',
  },
  {
    id: 'node-static',
    name: 'Hızlı Müşteri Vitrin Sayfası',
    platform: 'static-html',
    status: 'canli',
    pdca: 'O',
    qualityScore: 88,
    url: 'https://pages.cloudflare.com',
    repoUrl: '',
    description:
      'Tek dosya saf HTML/CSS ile hazırlanmış, sıfır bağımlılıklı ultra hızlı proje sunum ve durum sayfası.',
    tags: ['html', 'vitrin', 'hızlı'],
    notes: {
      P: '100 Lighthouse performans skoruyla proje özetini paylaşmak.',
      U: 'Saf HTML/CSS şablonu oluşturuldu.',
      K: 'Mobilde ve masaüstünde <0.4s açılış süresi doğrulandı.',
      O: 'TKY ağından tek tıkla durum özeti alabilecek şekilde güncellendi.',
    },
    checklist: [
      { id: 'c15', text: 'Lighthouse Performans > 95', done: true },
      { id: 'c16', text: 'Mobil duyarlılık testi', done: true },
    ],
    x: 0,
    y: 255,
    updatedAt: '2026-12-16',
  },
];

export const INITIAL_EDGES: ProjectEdge[] = [
  {
    id: 'e1',
    sourceId: 'node-figma',
    targetId: 'node-tky-hub',
    relation: 'tasarim-kod',
    label: 'UI Bileşenleri',
  },
  {
    id: 'e2',
    sourceId: 'node-aistudio',
    targetId: 'node-tky-hub',
    relation: 'prompt-akisi',
    label: 'Kalite Puanlama',
  },
  {
    id: 'e3',
    sourceId: 'node-chatgpt',
    targetId: 'node-aistudio',
    relation: 'prompt-akisi',
    label: 'PUKÖ Şablonları',
  },
  {
    id: 'e4',
    sourceId: 'node-arena',
    targetId: 'node-aistudio',
    relation: 'kalite-revizyon',
    label: 'Model Seçimi',
  },
  {
    id: 'e5',
    sourceId: 'node-codex',
    targetId: 'node-tky-hub',
    relation: 'kalite-revizyon',
    label: 'Otomatik Test',
  },
  {
    id: 'e6',
    sourceId: 'node-tky-hub',
    targetId: 'node-static',
    relation: 'api-veri',
    label: 'Durum Özeti',
  },
  {
    id: 'e7',
    sourceId: 'node-figma',
    targetId: 'node-static',
    relation: 'tasarim-kod',
    label: 'Stil Rehberi',
  },
  {
    id: 'e8',
    sourceId: 'node-chatgpt',
    targetId: 'node-tky-hub',
    relation: 'bagimlilik',
    label: 'TKY Kuralları',
  },
];
