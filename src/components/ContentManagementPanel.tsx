import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileSpreadsheet,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  AnalyticsRow,
  VET_NOT_CATEGORIES,
  VetNotCategoryId,
  evaluateEditorialScript,
  generateAnalyticsCsvTemplate,
  parseAnalyticsCsv,
} from '../engine/contentIntelligenceEngine.ts';
import { VetNotProject } from '../engine/projectCatalog.ts';
import {
  CLOSING_CALLOUT_TYPE_LABELS,
  INITIAL_CLOSING_CALLOUT_LEDGER,
} from '../engine/publishPackage.ts';

interface ContentManagementPanelProps {
  project: VetNotProject;
  onChangeProject: (updated: VetNotProject) => void;
  onCreateNewProject: () => void;
}

export const ContentManagementPanel: React.FC<ContentManagementPanelProps> = ({
  project,
  onChangeProject,
  onCreateNewProject,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [analyticsRows, setAnalyticsRows] = useState<AnalyticsRow[]>([]);
  const [analyticsWarnings, setAnalyticsWarnings] = useState<string[]>([]);

  const qc = evaluateEditorialScript({
    script: project.script,
    sceneCount: project.scenes.length,
    hasHookTitle: Boolean(project.youtube.firstFrameText.trim()),
    hasVoiceover: project.voiceoverStatus === 'READY_LOCAL_MP3',
    hasVerifiedSource: project.hasVerifiedSource,
  });

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Clipboard blocked in sandbox fallback ignored
    }
  };

  const handleDownloadCsvTemplate = () => {
    const csv = generateAnalyticsCsvTemplate();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'analytics-import-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportAnalytics = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    if (file.name.endsWith('.json')) {
      try {
        const parsed = JSON.parse(text);
        const rows = Array.isArray(parsed) ? parsed : [];
        setAnalyticsRows(rows);
        setAnalyticsWarnings(
          rows.length < 10
            ? [`Düşük örneklem uyarısı (${rows.length}/10 video): En az 10 video önerilir.`]
            : []
        );
      } catch {
        setAnalyticsWarnings(['JSON dosyası ayrıştırılamadı.']);
      }
    } else {
      const { rows, warnings } = parseAnalyticsCsv(text);
      setAnalyticsRows(rows);
      setAnalyticsWarnings(warnings);
    }
  };

  const fullMetadataBlock = [
    `Başlık: ${project.youtube.primaryTitle}`,
    `Alternatifler:\n- ${project.youtube.alternatives.join('\n- ')}`,
    `Açıklama:\n${project.youtube.description}`,
    `Hashtag'ler:\n${project.youtube.hashtags.join(' ')}`,
    `Sabit Yorum:\n${project.youtube.pinnedComment}`,
  ].join('\n\n');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Left 7 columns: Script, Hook, Scenes */}
      <div className="lg:col-span-7 space-y-6">
        <section className="bg-[#0D1526] border border-[#1E293B] rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-100">Konu & Seslendirme Senaryosu</h2>
              <p className="text-xs text-slate-400">
                Hedef aralık: 35–42 sn (maks. 48 sn) · Orijinal ses hızı 1.0x korunur
              </p>
            </div>
            <button
              type="button"
              onClick={onCreateNewProject}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-300 bg-emerald-950/50 border border-emerald-700/60 rounded-lg hover:bg-emerald-900/50 transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Yeni Konu Ekle
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-400">Video Konusu</span>
              <input
                type="text"
                value={project.title}
                onChange={(e) => onChangeProject({ ...project, title: e.target.value })}
                className="w-full px-3 py-2 text-sm border border-[#1E293B] rounded-xl bg-[#09101E] text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-400">İçerik Kategorisi (13 Resmi Sınıf)</span>
              <select
                value={project.category}
                onChange={(e) => {
                  const cat = e.target.value as VetNotCategoryId;
                  onChangeProject({
                    ...project,
                    category: cat,
                    mood: VET_NOT_CATEGORIES[cat].mood,
                  });
                }}
                className="w-full px-3 py-2 text-sm border border-[#1E293B] rounded-xl bg-[#09101E] text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              >
                {Object.values(VET_NOT_CATEGORIES).map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <label className="block space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-400">Türkçe Seslendirme Metni</span>
              <span className="tabular-nums text-slate-400">
                {qc.wordCount} kelime · Tahmini {qc.estimatedDurationSec} sn · Kayıtlı süre {project.durationSec.toFixed(2)} sn
              </span>
            </div>
            <textarea
              rows={5}
              value={project.script}
              onChange={(e) => onChangeProject({ ...project, script: e.target.value })}
              className="w-full px-3 py-2.5 text-sm leading-relaxed border border-[#1E293B] rounded-xl bg-[#09101E] text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-400">Bilimsel Kaynak / Rehber</span>
              <input
                type="text"
                value={project.scientificSource}
                onChange={(e) =>
                  onChangeProject({ ...project, scientificSource: e.target.value })
                }
                className="w-full px-3 py-2 text-sm border border-[#1E293B] rounded-xl bg-[#09101E] text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </label>

            <div className="flex items-end pb-2">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={project.hasVerifiedSource}
                  onChange={(e) =>
                    onChangeProject({ ...project, hasVerifiedSource: e.target.checked })
                  }
                  className="w-4 h-4 accent-sky-400"
                />
                Bilimsel kaynak doğrulandı (Yayın Kapısı)
              </label>
            </div>
          </div>
        </section>

        {/* Scene list */}
        <section className="bg-[#0D1526] border border-[#1E293B] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-100">Sahne Planı ({project.scenes.length} Sahne)</h2>
            <span className="text-xs text-slate-400">Görsel tempo & karakter atamaları</span>
          </div>
          <div className="divide-y divide-[#1E293B]">
            {project.scenes.map((scene, index) => (
              <div key={scene.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 flex-1">
                  <div className="text-xs text-slate-400 tabular-nums">
                    Sahne {index + 1} · {scene.primaryCharacter}
                    {scene.secondaryCharacter ? ` + ${scene.secondaryCharacter}` : ''}
                    {scene.isClinicalClosing ? ' · Klinik Kapanış Bandı' : ''}
                  </div>
                  <input
                    type="text"
                    value={scene.cardTitle}
                    onChange={(e) => {
                      const next = project.scenes.map((s) =>
                        s.id === scene.id ? { ...s, cardTitle: e.target.value } : s
                      );
                      onChangeProject({ ...project, scenes: next });
                    }}
                    className="w-full px-2.5 py-1.5 text-sm font-semibold border border-[#1E293B] rounded-lg bg-[#09101E] text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-500"
                  />
                </div>
                <select
                  value={scene.expression}
                  onChange={(e) => {
                    const next = project.scenes.map((s) =>
                      s.id === scene.id
                        ? { ...s, expression: e.target.value as typeof s.expression }
                        : s
                    );
                    onChangeProject({ ...project, scenes: next });
                  }}
                  className="px-2.5 py-1.5 text-xs border border-[#1E293B] rounded-lg bg-[#09101E] text-slate-200"
                >
                  <option value="curious">Meraklı</option>
                  <option value="playful">Oyuncu</option>
                  <option value="alert">Tetikte</option>
                  <option value="happy">Mutlu</option>
                  <option value="calm">Sakin</option>
                  <option value="sniffing">Koklama</option>
                  <option value="loving">Sevecen</option>
                  <option value="concerned">Endişeli</option>
                  <option value="discomfort">Ağrı / Stres (FGS)</option>
                </select>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Right 5 columns: Editorial QC Gate, YouTube Metadata, Analytics */}
      <div className="lg:col-span-5 space-y-6">
        <section className="bg-[#0D1526] border border-[#1E293B] rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-100">Bilimsel Güvenlik & Editoryal Denetim</h2>
              <p className="text-xs text-slate-400">
                Gerçek YouTube izlenme metriği değildir; editoryal kontrol listesidir.
              </p>
            </div>
            <div className="text-right tabular-nums">
              <div className="text-xl font-extrabold text-emerald-400">{qc.checklistScore}/100</div>
              <div className="text-xs text-slate-400">Kontrol Puanı</div>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-semibold">
            {qc.publishReady ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-400">
                <ShieldCheck className="w-4 h-4" />
                Yayın Hazır (Bilimsel Kapı + Seslendirme Tamam)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-amber-400">
                <ShieldAlert className="w-4 h-4" />
                Taslak / Beklemede ({qc.scientificStatus})
              </span>
            )}
          </div>

          {qc.issues.length > 0 ? (
            <ul className="space-y-2 text-xs">
              {qc.issues.map((issue, idx) => (
                <li
                  key={idx}
                  className={`p-2.5 rounded-xl border ${
                    issue.severity === 'error'
                      ? 'bg-red-950/50 border-red-800/60 text-red-200'
                      : 'bg-amber-950/40 border-amber-800/60 text-amber-200'
                  }`}
                >
                  <div className="font-bold">{issue.rule}</div>
                  <div className="mt-0.5 opacity-90">{issue.detail}</div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-emerald-200 bg-emerald-950/40 border border-emerald-800/60 rounded-xl p-2.5">
              Metin akıcı, doğal Türkçe kurallarına uygun ve bilimsel abartı içermiyor.
            </p>
          )}
        </section>

        {/* YouTube Shorts Metadata */}
        <section className="bg-[#0D1526] border border-[#1E293B] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-slate-100">YouTube Shorts Metadata</h2>
            <button
              type="button"
              onClick={() => handleCopy('all', fullMetadataBlock)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold bg-emerald-500 text-slate-950 rounded-lg hover:bg-emerald-400 transition-colors whitespace-nowrap shrink-0"
            >
              {copiedKey === 'all' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copiedKey === 'all' ? 'Kopyalandı' : 'Tümünü Kopyala'}
            </button>
          </div>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-400">Önerilen Başlık</span>
            <input
              type="text"
              value={project.youtube.primaryTitle}
              onChange={(e) =>
                onChangeProject({
                  ...project,
                  youtube: { ...project.youtube, primaryTitle: e.target.value },
                })
              }
              className="w-full px-3 py-1.5 text-sm font-semibold border border-[#1E293B] rounded-lg bg-[#09101E] text-slate-100"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-400">Açıklama</span>
            <textarea
              rows={3}
              value={project.youtube.description}
              onChange={(e) =>
                onChangeProject({
                  ...project,
                  youtube: { ...project.youtube, description: e.target.value },
                })
              }
              className="w-full px-3 py-1.5 text-xs leading-relaxed border border-[#1E293B] rounded-lg bg-[#09101E] text-slate-100"
            />
          </label>

          {project.playlist && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2.5 py-1 rounded-lg bg-[#09101E] border border-[#1E293B] text-slate-300">
                Oynatma listesi: <strong className="text-emerald-300">{project.playlist}</strong>
              </span>
              {project.seriesLabel && (
                <span className="px-2.5 py-1 rounded-lg bg-[#09101E] border border-[#1E293B] text-amber-300 font-semibold">
                  {project.seriesLabel}
                </span>
              )}
            </div>
          )}

          {project.closingVariantB && (
            <div className="space-y-1.5 pt-1">
              <span className="text-xs font-medium text-slate-400">Kapanış Sürümü</span>
              <div className="flex gap-2">
                {(['A', 'B'] as const).map((v) => {
                  const active = (project.closingVariant ?? 'A') === v;
                  return (
                    <button
                      key={v}
                      type="button"
                      onClick={() => onChangeProject({ ...project, closingVariant: v })}
                      className={`px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors ${
                        active
                          ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                          : 'bg-[#09101E] text-slate-300 border-[#1E293B] hover:border-slate-500'
                      }`}
                    >
                      {v === 'A' ? 'Sürüm A (Seri Çağrısı)' : 'Sürüm B (Yorum Sorusu)'}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <label className="block space-y-1">
            <span className="text-xs font-medium text-slate-400">Sabit Yorum</span>
            <input
              type="text"
              value={project.youtube.pinnedComment}
              onChange={(e) =>
                onChangeProject({
                  ...project,
                  youtube: { ...project.youtube, pinnedComment: e.target.value },
                })
              }
              className="w-full px-3 py-1.5 text-xs border border-[#1E293B] rounded-lg bg-[#09101E] text-slate-100"
            />
          </label>

          <div className="space-y-1">
            <span className="text-xs font-medium text-slate-400">Hashtag'ler</span>
            <p className="text-xs text-sky-400 font-medium">
              {project.youtube.hashtags.join(' ')}
            </p>
          </div>
        </section>

        {/* Analytics Import (§20) */}
        <section className="bg-[#0D1526] border border-[#1E293B] rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-100">YouTube Analytics İçe Aktarım</h2>
              <p className="text-xs text-slate-400">19 alanlı resmi şema · Sahte metrik üretilmez</p>
            </div>
            <FileSpreadsheet className="w-4 h-4 text-slate-400" />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleDownloadCsvTemplate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-[#1E293B] bg-[#09101E] text-slate-200 rounded-lg hover:bg-slate-800 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              CSV Şablonu İndir
            </button>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-sky-500 text-slate-950 rounded-lg hover:bg-sky-400 cursor-pointer whitespace-nowrap">
              <Upload className="w-3.5 h-3.5" />
              CSV / JSON Yükle
              <input
                type="file"
                accept=".csv,.json"
                onChange={handleImportAnalytics}
                className="hidden"
              />
            </label>
          </div>

          {analyticsWarnings.map((w, i) => (
            <div key={i} className="text-xs text-amber-200 bg-amber-950/40 border border-amber-800/60 rounded-lg p-2">
              {w}
            </div>
          ))}

          {analyticsRows.length > 0 && (
            <div className="overflow-x-auto border border-[#1E293B] rounded-lg">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#09101E] text-slate-400">
                  <tr>
                    <th className="px-2.5 py-1.5">Başlık</th>
                    <th className="px-2.5 py-1.5 text-right">İzlenme</th>
                    <th className="px-2.5 py-1.5 text-right">İzleme %</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E293B] tabular-nums">
                  {analyticsRows.map((row) => (
                    <tr key={row.video_id}>
                      <td className="px-2.5 py-1.5 truncate max-w-[160px] text-slate-200">{row.title}</td>
                      <td className="px-2.5 py-1.5 text-right text-slate-200">{row.views.toLocaleString('tr-TR')}</td>
                      <td className="px-2.5 py-1.5 text-right text-emerald-400">{row.avg_percentage_viewed}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Kapanış Çağrısı Defteri (v4.1) */}
        <section className="bg-[#0D1526] border border-[#1E293B] rounded-2xl p-5 space-y-3">
          <div>
            <h2 className="text-base font-bold text-slate-100">
              Kapanış Çağrısı Defteri ({INITIAL_CLOSING_CALLOUT_LEDGER.length} Video)
            </h2>
            <p className="text-xs text-slate-400">
              Tekrar, kalıp ve tür çakışmalarını önlemek için kayıtlı kapanış cümleleri
            </p>
          </div>
          <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
            {INITIAL_CLOSING_CALLOUT_LEDGER.map((entry, idx) => (
              <div
                key={entry.projectId}
                className="p-2.5 rounded-xl bg-[#09101E] border border-[#1E293B] text-xs space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-200 truncate max-w-[230px]">
                    {idx + 1}. {entry.title}
                  </span>
                  <span className="px-2 py-0.5 rounded border border-sky-700/60 bg-sky-950/50 text-sky-300 text-[10px] font-semibold shrink-0">
                    {CLOSING_CALLOUT_TYPE_LABELS[entry.type]}
                  </span>
                </div>
                <div className="text-slate-300 leading-snug">{entry.closingText}</div>
                <div className="text-[10px] text-slate-500">
                  Fiil: {entry.verb} · Kalıp: {entry.pattern}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
