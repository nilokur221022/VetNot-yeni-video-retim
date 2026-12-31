import React, { useEffect, useRef, useState } from 'react';
import {
  CHARACTER_ANGLES,
  CHARACTER_EXPRESSIONS,
  CharacterAngle,
  CharacterAnimation,
  CharacterExpression,
  DogAppearanceMode,
  VETNOT_CHARACTER_REGISTRY,
  VetNotCharacterId,
} from '../characters/characterRegistry.ts';
import { drawVetNotCharacter } from '../characters/characterRenderer.ts';
import { drawPaperBackdrop, drawVideoRoomEnvironment } from '../engine/visualStyleEngine.ts';

const ANIMATIONS: Array<{ id: CharacterAnimation; label: string }> = [
  { id: 'sit', label: 'Oturuş (Mırmır Varsayılan)' },
  { id: 'rubStretch', label: 'Sırnaşma / Sırt Kavisi (Kedi)' },
  { id: 'curledSleep', label: 'Kıvrılarak Uyuma (Kedi)' },
  { id: 'liePurr', label: 'Yatarak Mırlama (Titreşimli)' },
  { id: 'crouchHide', label: 'Saklanma / Çömelme' },
  { id: 'pawPlay', label: 'Pati Kaldırma / Oyun' },
  { id: 'petting', label: 'Okşama / Etkileşim (İnsan)' },
  { id: 'thumbsUp', label: 'Başparmak Yukarı (İnsan)' },
  { id: 'thinkingChin', label: 'Çene Düşünme Pozu (İnsan)' },
  { id: 'pointPanel', label: 'İşaret Parmağı Anlatım (İnsan)' },
  { id: 'holdClipboard', label: 'Klinik Pano Tutma (Dr. Can)' },
  { id: 'crossedArms', label: 'Kollar Bağlı Duruş (İnsan)' },
  { id: 'waveHello', label: 'El Sallama / Kapanış (İnsan)' },
  { id: 'phoneCall', label: 'Telefonla Konuşma (İnsan)' },
  { id: 'takePhoto', label: 'Fotoğraf Çekme (İnsan)' },
  { id: 'stopGesture', label: 'Dur İşareti (İnsan)' },
  { id: 'explainClinic', label: 'Klinik Anlatım Döngüsü (Dr. Can)' },
  { id: 'walk', label: 'Yürüyüş Döngüsü' },
  { id: 'runZoomies', label: 'Hızlı Koşu (Zoomies)' },
  { id: 'headTilt', label: 'Baş Eğme' },
  { id: 'sniff', label: 'Koklama' },
  { id: 'tremble', label: 'Titreme (Belirti)' },
];

export const CharacterStudioPanel: React.FC = () => {
  const [selectedId, setSelectedId] = useState<VetNotCharacterId>('VETNOT_CAT_01');
  const [angle, setAngle] = useState<CharacterAngle>('front');
  const [expression, setExpression] = useState<CharacterExpression>('curious');
  const [animation, setAnimation] = useState<CharacterAnimation>('sit');
  const [dogMode, setDogMode] = useState<DogAppearanceMode>('naturalQuadruped');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const activeChar = VETNOT_CHARACTER_REGISTRY[selectedId];

  useEffect(() => {
    let rafId = 0;
    const start = performance.now();

    const loop = (now: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const t = (now - start) / 1000;
          ctx.save();
          drawPaperBackdrop(ctx, 'curious', false);
          drawVideoRoomEnvironment(ctx, {
            isClinic: selectedId === 'VETNOT_VET_FEMALE_01',
            hasRug: true,
            hasPlant: true,
            hasCushion: selectedId === 'VETNOT_CAT_01' && animation === 'sit',
          });

          drawVetNotCharacter(ctx, {
            id: selectedId,
            x: selectedId === 'VETNOT_CAT_01' && animation === 'sit' ? 600 : 540,
            y: selectedId === 'VETNOT_CAT_01' && animation === 'sit' ? 1205 : 1295,
            scale: activeChar.species === 'human' ? 1.68 : 2.5,
            angle,
            expression,
            animation,
            timeSec: t,
            dogMode,
          });
          ctx.restore();
        }
      }
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [selectedId, angle, expression, animation, dogMode, activeChar.species]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-5 flex justify-center">
        <div className="w-full max-w-[380px] bg-[#0D1526] border border-[#1E293B] rounded-2xl p-3">
          <div className="w-full aspect-[9/16] bg-[#FFF8E6] rounded-xl overflow-hidden">
            <canvas
              ref={canvasRef}
              width={1080}
              height={1920}
              className="w-full h-full block"
            />
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 space-y-5">
        <section className="bg-[#0D1526] border border-[#1E293B] rounded-2xl p-5 space-y-4">
          <div>
            <h2 className="text-base font-bold text-slate-100">
              Vet Not Karakterleri & Eklem Rig Stüdyosu (9:16)
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Emre, Elif, erkek veteriner hekim Dr. Can, Mırmır (turuncu tekir kedi) ve Pati (mavi-gri köpek)
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {Object.values(VETNOT_CHARACTER_REGISTRY).map((char) => (
              <button
                key={char.id}
                type="button"
                onClick={() => setSelectedId(char.id)}
                className={`text-left p-3 rounded-xl border transition-colors ${
                  selectedId === char.id
                    ? 'bg-sky-500/15 border-sky-400 text-white'
                    : 'bg-[#09101E] border-[#1E293B] text-slate-300 hover:border-slate-600'
                }`}
              >
                <div className="text-sm font-bold">{char.name}</div>
                <div className="text-xs text-slate-400 mt-0.5">{char.role}</div>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-400">Görünüm Açısı (6 Açı)</span>
              <select
                value={angle}
                onChange={(e) => setAngle(e.target.value as CharacterAngle)}
                className="w-full px-3 py-2 text-sm border border-[#1E293B] rounded-xl bg-[#09101E] text-slate-100"
              >
                {CHARACTER_ANGLES.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-400">İfade (12 Yüz İfadesi)</span>
              <select
                value={expression}
                onChange={(e) => setExpression(e.target.value as CharacterExpression)}
                className="w-full px-3 py-2 text-sm border border-[#1E293B] rounded-xl bg-[#09101E] text-slate-100"
              >
                {CHARACTER_EXPRESSIONS.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-400">Canlı Animasyon Poza Geçişi</span>
              <select
                value={animation}
                onChange={(e) => setAnimation(e.target.value as CharacterAnimation)}
                className="w-full px-3 py-2 text-sm border border-[#1E293B] rounded-xl bg-[#09101E] text-slate-100"
              >
                {ANIMATIONS.map((an) => (
                  <option key={an.id} value={an.id}>
                    {an.label}
                  </option>
                ))}
              </select>
            </label>

            {selectedId === 'VETNOT_DOG_01' && (
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-400">Köpek Görünüm Modu</span>
                <select
                  value={dogMode}
                  onChange={(e) => setDogMode(e.target.value as DogAppearanceMode)}
                  className="w-full px-3 py-2 text-sm border border-[#1E293B] rounded-xl bg-[#09101E] text-slate-100"
                >
                  <option value="naturalQuadruped">Doğal Dört Ayaklı (Varsayılan)</option>
                  <option value="anthropomorphicMascot">Maskot Modu</option>
                </select>
              </label>
            )}
          </div>
        </section>

        <section className="bg-[#0D1526] border border-[#1E293B] rounded-2xl p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-100">
            {activeChar.name} · Kimlik Özellikleri
          </h3>
          <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
            {activeChar.signatureDetails.map((detail, idx) => (
              <li key={idx}>{detail}</li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {activeChar.primaryColors.map((hex) => (
              <div key={hex} className="flex items-center gap-1.5 text-xs text-slate-300 tabular-nums">
                <span
                  className="inline-block w-4 h-4 rounded border border-slate-600"
                  style={{ backgroundColor: hex }}
                />
                <span>{hex}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
