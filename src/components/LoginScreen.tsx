import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Network,
  Settings2,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { AuthUser } from '../types';
import {
  decodeGoogleJwt,
  getGoogleClientId,
  saveGoogleClientId,
} from '../utils/auth';
import { PLATFORM_LIST } from '../data/platforms';

interface GoogleAccountsId {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
    auto_select?: boolean;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: string;
      size?: string;
      width?: number;
      text?: string;
      shape?: string;
      locale?: string;
    }
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsId;
      };
    };
  }
}

interface LoginScreenProps {
  onLogin: (user: AuthUser) => void;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
  const [clientId, setClientId] = useState<string>(() => getGoogleClientId());
  const [draftClientId, setDraftClientId] = useState<string>(() => getGoogleClientId());
  const [showConfig, setShowConfig] = useState<boolean>(false);
  const [gisReady, setGisReady] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const googleBtnRef = useRef<HTMLDivElement | null>(null);

  const currentOrigin =
    typeof window !== 'undefined' ? window.location.origin : '';

  useEffect(() => {
    if (!clientId) {
      setGisReady(false);
      return;
    }

    let attempts = 0;
    const tryInit = () => {
      const gis = window.google?.accounts?.id;
      if (!gis || !googleBtnRef.current) {
        attempts += 1;
        if (attempts < 25) {
          timer = window.setTimeout(tryInit, 200);
        }
        return;
      }
      try {
        googleBtnRef.current.innerHTML = '';
        gis.initialize({
          client_id: clientId,
          callback: (response) => {
            if (!response.credential) {
              setError('Google kimlik doğrulama yanıtı alınamadı.');
              return;
            }
            const decoded = decodeGoogleJwt(response.credential);
            if (!decoded) {
              setError('Google oturum bilgisi çözümlenemedi.');
              return;
            }
            setError(null);
            onLogin(decoded);
          },
        });
        gis.renderButton(googleBtnRef.current, {
          theme: 'filled_black',
          size: 'large',
          width: 320,
          text: 'continue_with',
          shape: 'pill',
          locale: 'tr',
        });
        setGisReady(true);
        setError(null);
      } catch {
        setError('Google Giriş bileşeni başlatılamadı. Client ID değerini kontrol edin.');
      }
    };

    let timer = window.setTimeout(tryInit, 100);
    return () => window.clearTimeout(timer);
  }, [clientId, onLogin]);

  const handleSaveClientId = (e: React.FormEvent) => {
    e.preventDefault();
    saveGoogleClientId(draftClientId);
    setClientId(draftClientId.trim());
    setShowConfig(false);
    setError(null);
  };

  const handleDemoLogin = () => {
    onLogin({
      id: 'demo-tky-user',
      name: 'TKY Yöneticisi (Demo)',
      email: 'demo@tky-agi.local',
      mode: 'demo',
    });
  };

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[#080C14] px-4">
      {/* Decorative Spider Web Backdrop */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-30"
        viewBox="0 0 1200 800"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <radialGradient id="webGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#6366F1" stopOpacity="0.35" />
            <stop offset="60%" stopColor="#A855F7" stopOpacity="0.08" />
            <stop offset="100%" stopColor="#080C14" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="600" cy="400" r="380" fill="url(#webGlow)" />
        {[90, 175, 260, 345, 430].map((r) => (
          <circle
            key={r}
            cx="600"
            cy="400"
            r={r}
            fill="none"
            stroke="rgba(148, 163, 184, 0.16)"
            strokeWidth="1"
            strokeDasharray={r % 2 === 0 ? '4 6' : undefined}
          />
        ))}
        {Array.from({ length: 12 }).map((_, i) => {
          const angle = (i * Math.PI * 2) / 12;
          return (
            <line
              key={i}
              x1="600"
              y1="400"
              x2={600 + Math.cos(angle) * 460}
              y2={400 + Math.sin(angle) * 460}
              stroke="rgba(148, 163, 184, 0.12)"
              strokeWidth="1"
            />
          );
        })}
        {PLATFORM_LIST.slice(0, 7).map((p, idx) => {
          const angle = (idx * Math.PI * 2) / 7 - Math.PI / 2;
          const x = 600 + Math.cos(angle) * 260;
          const y = 400 + Math.sin(angle) * 260;
          return (
            <g key={p.id} className="animate-pulse-slow">
              <circle cx={x} cy={y} r="14" fill={p.color} fillOpacity="0.18" />
              <circle cx={x} cy={y} r="5" fill={p.color} />
            </g>
          );
        })}
      </svg>

      {/* Main Auth Card */}
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-slate-800/90 bg-slate-950/85 p-7 shadow-2xl shadow-indigo-950/40 backdrop-blur-xl">
        <div className="mb-6 flex flex-col items-center text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-indigo-500/25 via-purple-500/20 to-cyan-500/20 shadow-lg shadow-indigo-500/15">
            <Network className="h-7 w-7 text-indigo-300" />
          </div>
          <span className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-indigo-300">
            <Sparkles className="h-3 w-3" />
            TOPLAM KALİTE YÖNETİMİ
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            TKY Örümcek Ağı
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
            AI Studio, Antigravity, Arena.ai, Codex, ChatGPT, Figma Coding ve
            Statik HTML projelerinizi tek ağda yönetin.
          </p>
        </div>

        {/* Platform Pill Preview */}
        <div className="mb-6 flex flex-wrap justify-center gap-1.5">
          {PLATFORM_LIST.slice(0, 7).map((p) => (
            <span
              key={p.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900/90 px-2.5 py-1 text-[11px] font-medium text-slate-300"
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: p.color }}
              />
              {p.label}
            </span>
          ))}
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        {/* Google Sign-In Section */}
        <div className="space-y-3">
          {clientId ? (
            <div className="flex flex-col items-center gap-2">
              <div
                ref={googleBtnRef}
                className="flex min-h-[44px] w-full items-center justify-center"
              />
              {!gisReady && (
                <p className="text-xs text-slate-500">
                  Google ile Bağlan butonu yükleniyor...
                </p>
              )}
              <button
                type="button"
                onClick={() => setShowConfig((v) => !v)}
                className="inline-flex items-center gap-1 text-xs text-slate-400 transition hover:text-indigo-300"
              >
                <Settings2 className="h-3.5 w-3.5" />
                Google Client ID Ayarını Düzenle
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setShowConfig((v) => !v)}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-700 bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-slate-100"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              Google ile Bağlan
            </button>
          )}

          {showConfig && (
            <form
              onSubmit={handleSaveClientId}
              className="rounded-xl border border-indigo-500/30 bg-slate-900/90 p-3.5 text-left"
            >
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
                <KeyRound className="h-3.5 w-3.5" />
                Google OAuth Client ID (İsteğe Bağlı)
              </div>
              <p className="mb-2.5 text-[11px] leading-relaxed text-slate-400">
                Gerçek Google girişi için Google Cloud OAuth Client ID&apos;nizi
                yapıştırın veya ortam değişkeni olarak{' '}
                <code className="rounded bg-slate-800 px-1 py-0.5 text-slate-200">
                  VITE_GOOGLE_CLIENT_ID
                </code>{' '}
                ekleyin. İzin verilen JavaScript kaynağı:
                <span className="mt-1 block truncate font-mono text-[10px] text-cyan-300">
                  {currentOrigin || 'https://*.pages.dev'}
                </span>
              </p>
              <input
                type="text"
                value={draftClientId}
                onChange={(e) => setDraftClientId(e.target.value)}
                placeholder="123456789-xxxx.apps.googleusercontent.com"
                className="mb-2.5 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
              />
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowConfig(false)}
                  className="rounded-lg px-2.5 py-1.5 text-xs text-slate-400 hover:text-slate-200"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Kaydet ve Etkinleştir
                </button>
              </div>
            </form>
          )}

          <div className="relative flex items-center py-1">
            <div className="flex-grow border-t border-slate-800" />
            <span className="mx-3 flex-shrink text-[11px] text-slate-500">
              veya hızlı test
            </span>
            <div className="flex-grow border-t border-slate-800" />
          </div>

          <button
            type="button"
            onClick={handleDemoLogin}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700/80 bg-slate-900/90 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-indigo-500/50 hover:bg-slate-800"
          >
            <UserCheck className="h-4 w-4 text-emerald-400" />
            Demo Olarak Hemen Giriş Yap
          </button>
        </div>

        <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-500/80" />
          Verileriniz tarayıcınızda saklanır ve JSON olarak yedeklenebilir.
        </div>
      </div>
    </div>
  );
};
