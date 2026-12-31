import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import type { VetNotProject } from '../engine/projectCatalog.ts';
import {
  PublishPackageData,
  buildDefaultPublishPackage,
  copyTextWithFallback,
  formatFullPublishPackage,
} from '../engine/publishPackage.ts';

interface PublishPackagePanelProps {
  project: VetNotProject;
}

const STORAGE_PREFIX = 'vetnot_publish_package_v41_';

function loadSavedPackage(project: VetNotProject): PublishPackageData {
  const defaults = buildDefaultPublishPackage(project);
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(`${STORAGE_PREFIX}${project.id}`);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PublishPackageData>;
    const alts = Array.isArray(parsed.alternatives) ? parsed.alternatives : [];
    return {
      primaryTitle:
        typeof parsed.primaryTitle === 'string' ? parsed.primaryTitle : defaults.primaryTitle,
      alternatives: [
        typeof alts[0] === 'string' ? alts[0] : defaults.alternatives[0],
        typeof alts[1] === 'string' ? alts[1] : defaults.alternatives[1],
        typeof alts[2] === 'string' ? alts[2] : defaults.alternatives[2],
      ],
      description:
        typeof parsed.description === 'string' ? parsed.description : defaults.description,
      viralHashtags:
        typeof parsed.viralHashtags === 'string' ? parsed.viralHashtags : defaults.viralHashtags,
      youtubeTags:
        typeof parsed.youtubeTags === 'string' ? parsed.youtubeTags : defaults.youtubeTags,
      pinnedComment:
        typeof parsed.pinnedComment === 'string' ? parsed.pinnedComment : defaults.pinnedComment,
    };
  } catch {
    return defaults;
  }
}

export const PublishPackagePanel: React.FC<PublishPackagePanelProps> = ({ project }) => {
  const [pkg, setPkg] = useState<PublishPackageData>(() => loadSavedPackage(project));
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  // Sync automatically whenever active project changes
  useEffect(() => {
    setPkg(loadSavedPackage(project));
    setCopiedKey(null);
  }, [project.id]);

  // Persist edits per video
  const updatePkg = (next: PublishPackageData) => {
    setPkg(next);
    try {
      window.localStorage.setItem(`${STORAGE_PREFIX}${project.id}`, JSON.stringify(next));
    } catch {
      // Storage unavailable in restricted context
    }
  };

  const handleReset = () => {
    const defaults = buildDefaultPublishPackage(project);
    setPkg(defaults);
    try {
      window.localStorage.removeItem(`${STORAGE_PREFIX}${project.id}`);
    } catch {
      // Ignore storage error
    }
  };

  const handleCopy = async (key: string, value: string) => {
    const ok = await copyTextWithFallback(value);
    if (!ok) return;
    if (timerRef.current) window.clearTimeout(timerRef.current);
    setCopiedKey(key);
    timerRef.current = window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, []);

  const titleLen = pkg.primaryTitle.length;
  const ytTagsLen = pkg.youtubeTags.length;
  const descHashtagCount = (pkg.description.match(/#[^\s#]+/g) ?? []).length;
  const viralHashtagCount = (pkg.viralHashtags.match(/#[^\s#]+/g) ?? []).length;

  const renderCopyButton = (key: string, text: string, label = 'Kopyala') => {
    const copied = copiedKey === key;
    return (
      <button
        type="button"
        onClick={() => handleCopy(key, text)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
          copied
            ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
            : 'bg-[#152036] border-[#24324B] text-slate-200 hover:bg-[#1D2B46]'
        }`}
      >
        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
        {copied ? 'Kopyalandı' : label}
      </button>
    );
  };

  return (
    <section className="w-full bg-[#0D1526] border border-[#1E293B] rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-[#1E293B]">
        <div>
          <h2 className="text-sm font-bold text-white">Yayın Paketi</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Aktif video: {project.title} — Düzenlemeler video bazında otomatik saklanır.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-[#152036] border border-[#24324B] text-slate-300 rounded-lg hover:bg-[#1D2B46] transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Varsayılana Dön
          </button>
          <button
            type="button"
            onClick={() => handleCopy('all', formatFullPublishPackage(pkg))}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold bg-[#10B981] text-slate-950 rounded-lg hover:bg-[#34D399] transition-colors whitespace-nowrap shrink-0"
          >
            {copiedKey === 'all' ? (
              <Check className="w-3.5 h-3.5" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
            {copiedKey === 'all' ? 'Kopyalandı' : 'Tümünü Kopyala'}
          </button>
        </div>
      </div>

      {/* Ana Başlık */}
      <div className="bg-[#09101E] border border-[#1E293B] rounded-xl p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-200">Ana Başlık</span>
            <span
              className={`text-[11px] tabular-nums font-semibold ${
                titleLen > 60 ? 'text-red-400' : 'text-slate-400'
              }`}
            >
              {titleLen}/60 karakter
            </span>
          </div>
          {renderCopyButton('primaryTitle', pkg.primaryTitle)}
        </div>
        <textarea
          rows={1}
          value={pkg.primaryTitle}
          onChange={(e) => updatePkg({ ...pkg, primaryTitle: e.target.value })}
          className="w-full px-3 py-2 text-sm font-semibold border border-[#1E293B] rounded-lg bg-[#0D1526] text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-y"
        />
      </div>

      {/* Alternatif Başlıklar */}
      <div className="bg-[#09101E] border border-[#1E293B] rounded-xl p-3.5 space-y-2.5">
        <div className="text-xs font-semibold text-slate-200">Alternatif Başlıklar (3 Adet)</div>
        {pkg.alternatives.map((alt, idx) => (
          <div key={idx} className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-slate-400 tabular-nums">
                Alternatif {idx + 1} · {alt.length}/60 karakter
              </span>
              {renderCopyButton(`alt-${idx}`, alt)}
            </div>
            <textarea
              rows={1}
              value={alt}
              onChange={(e) => {
                const nextAlts: [string, string, string] = [
                  pkg.alternatives[0],
                  pkg.alternatives[1],
                  pkg.alternatives[2],
                ];
                nextAlts[idx] = e.target.value;
                updatePkg({ ...pkg, alternatives: nextAlts });
              }}
              className="w-full px-3 py-1.5 text-xs font-medium border border-[#1E293B] rounded-lg bg-[#0D1526] text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-y"
            />
          </div>
        ))}
      </div>

      {/* Açıklama */}
      <div className="bg-[#09101E] border border-[#1E293B] rounded-xl p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-200">Açıklama</span>
            <span
              className={`text-[11px] tabular-nums font-semibold ${
                descHashtagCount > 8 ? 'text-red-400' : 'text-slate-400'
              }`}
            >
              {descHashtagCount}/8 hashtag
            </span>
          </div>
          {renderCopyButton('description', pkg.description)}
        </div>
        <textarea
          rows={6}
          value={pkg.description}
          onChange={(e) => updatePkg({ ...pkg, description: e.target.value })}
          className="w-full px-3 py-2 text-xs leading-relaxed border border-[#1E293B] rounded-lg bg-[#0D1526] text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-y"
        />
      </div>

      {/* Viral Etiketler & YouTube Etiketleri */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="bg-[#09101E] border border-[#1E293B] rounded-xl p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-200">Viral Etiketler</span>
              <span
                className={`text-[11px] tabular-nums font-semibold ${
                  viralHashtagCount < 8 || viralHashtagCount > 12
                    ? 'text-amber-400'
                    : 'text-slate-400'
                }`}
              >
                {viralHashtagCount} hashtag (8–12)
              </span>
            </div>
            {renderCopyButton('viralHashtags', pkg.viralHashtags)}
          </div>
          <textarea
            rows={3}
            value={pkg.viralHashtags}
            onChange={(e) => updatePkg({ ...pkg, viralHashtags: e.target.value })}
            className="w-full px-3 py-2 text-xs leading-relaxed border border-[#1E293B] rounded-lg bg-[#0D1526] text-sky-300 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-y"
          />
        </div>

        <div className="bg-[#09101E] border border-[#1E293B] rounded-xl p-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-200">YouTube Etiketleri</span>
              <span
                className={`text-[11px] tabular-nums font-semibold ${
                  ytTagsLen > 400 ? 'text-red-400' : 'text-slate-400'
                }`}
              >
                {ytTagsLen}/400 karakter
              </span>
            </div>
            {renderCopyButton('youtubeTags', pkg.youtubeTags)}
          </div>
          <textarea
            rows={3}
            value={pkg.youtubeTags}
            onChange={(e) => updatePkg({ ...pkg, youtubeTags: e.target.value })}
            className="w-full px-3 py-2 text-xs leading-relaxed border border-[#1E293B] rounded-lg bg-[#0D1526] text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-y"
          />
        </div>
      </div>

      {/* Sabit Yorum */}
      <div className="bg-[#09101E] border border-[#1E293B] rounded-xl p-3.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-200">Sabit Yorum</span>
          {renderCopyButton('pinnedComment', pkg.pinnedComment)}
        </div>
        <textarea
          rows={2}
          value={pkg.pinnedComment}
          onChange={(e) => updatePkg({ ...pkg, pinnedComment: e.target.value })}
          className="w-full px-3 py-2 text-xs leading-relaxed border border-[#1E293B] rounded-lg bg-[#0D1526] text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500 resize-y"
        />
      </div>
    </section>
  );
};
