import React, { useState } from 'react';
import { createNewWorld, CULTURES, TROOP_DEFS } from '../data/worldData';
import { GameSettings, GameWorldState, KingdomId, TroopType } from '../types/game';
import { BookOpen, Crown, Settings, X } from 'lucide-react';

interface EncyclopediaModalProps {
  world?: GameWorldState | null;
  onClose: () => void;
}

export const EncyclopediaModal: React.FC<EncyclopediaModalProps> = ({ world, onClose }) => {
  const [section, setSection] = useState<'history' | 'kingdoms' | 'troops' | 'systems'>(
    world ? 'history' : 'kingdoms'
  );
  const sampleWorld = React.useMemo(
    () =>
      createNewWorld({
        nameAr: 'مرجع',
        age: 25,
        gender: 'male',
        culture: 'imperial',
        background: 'knight',
        skinColor: '#d7a982',
        hairColor: '#2b211a',
        beardStyle: 'short',
        primaryColor: '#a93226',
        secondaryColor: '#e2b24f',
        emblem: 'eagle',
        kingdomNameAr: 'أوريليا',
        extraSkills: {},
      }),
    []
  );
  const activeWorld = world || sampleWorld;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4">
      <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col rounded-xl bg-[#131720] border border-[#c89b3c]/40 overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-4 sm:px-6 py-2.5 sm:py-4 border-b border-white/10 bg-[#0d1016]">
          <h2 className="font-display text-2xl font-bold text-[#e2b857] flex items-center gap-2">
            <BookOpen className="w-5 h-5" /> موسوعة عصر الممالك والغزوات
          </h2>
          <button onClick={onClose} className="p-1.5 rounded bg-white/5 hover:bg-white/15 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex flex-wrap gap-2 px-6 py-3 border-b border-white/10 bg-[#10141d]">
          {(
            [
              ['history', 'التاريخ الحي والأحداث'],
              ['kingdoms', 'الممالك والملوك والورثة'],
              ['troops', 'أصناف الجنود السبعة'],
              ['systems', 'أنظمة الغزو والحصار والتكتيكات'],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              onClick={() => setSection(id)}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                section === id ? 'bg-[#c89b3c] text-[#111318]' : 'bg-[#1a202c] text-[#c7c1b3]'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {section === 'history' && (
            <div className="space-y-3">
              <div className="text-xs text-[#9ba1ae] mb-2">
                توثّق الموسوعة كل حرب كبرى، تتويج ملك جديد، سقوط مملكة، أو ثورة شعبية عبر العصور.
              </div>
              {(activeWorld.history || []).map((h) => (
                <div
                  key={h.id}
                  className="rounded-lg bg-[#0d1016] border border-white/10 p-4 flex items-start justify-between gap-3"
                >
                  <div>
                    <div className="font-bold text-sm text-white">{h.titleAr}</div>
                    <p className="text-xs text-[#9ba1ae] mt-1 leading-relaxed">{h.summaryAr}</p>
                  </div>
                  <span className="text-xs text-[#c89b3c] tabular-nums shrink-0">
                    سنة {h.year}م · يوم {h.day}
                  </span>
                </div>
              ))}
            </div>
          )}

          {section === 'kingdoms' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(Object.keys(activeWorld.kingdoms) as KingdomId[])
                .filter((k) => k !== 'player_kingdom' || activeWorld.player.rank === 'king' || activeWorld.player.rank === 'emperor')
                .map((kId) => {
                  const k = activeWorld.kingdoms[kId];
                  const cult = CULTURES.find((c) => c.id === k.culture);
                  return (
                    <div key={kId} className="rounded-lg bg-[#0d1016] border border-white/10 p-4">
                      <div className="flex items-center justify-between gap-2.5 mb-1.5">
                        <div className="flex items-center gap-2">
                          <span className="w-3 h-5 rounded" style={{ background: k.color }} />
                          <span className="font-bold text-base text-white">{k.nameAr}</span>
                        </div>
                        {k.isFallen && <span className="text-xs text-rose-400 font-bold">سقطت</span>}
                      </div>
                      <div className="text-xs text-[#c89b3c] mb-1">
                        الحاكم: {k.rulerNameAr} · ولي العهد: {k.crownPrinceNameAr} · {cult?.nameAr}
                      </div>
                      <p className="text-xs text-[#9ba1ae] leading-relaxed">{k.descriptionAr}</p>
                    </div>
                  );
                })}
            </div>
          )}

          {section === 'troops' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 tabular-nums">
              {(Object.keys(TROOP_DEFS) as TroopType[]).map((t) => {
                const d = TROOP_DEFS[t];
                return (
                  <div key={t} className="rounded-lg bg-[#0d1016] border border-white/10 p-4">
                    <div className="font-bold text-sm text-white">{d.nameAr}</div>
                    <div className="text-xs text-[#c89b3c] mt-0.5">{d.roleAr}</div>
                    <div className="text-xs text-[#9ba1ae] mt-2">
                      الصحة {d.hp} · الهجوم {d.attack} · الدفاع {d.defense} · الراتب {d.dailyWage}د
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {section === 'systems' && (
            <div className="space-y-3 text-sm text-[#c7c1b3] leading-relaxed">
              <div className="rounded-lg bg-[#0d1016] border border-white/10 p-4">
                <h4 className="font-bold text-[#e2b857] mb-1">الغزو الشامل والحملات العسكرية</h4>
                <p>تشن الممالك حملات منظمة عبر خريطة الحرب لاحتلال المدن والقلاع وتغيير الحدود. يمكنك إطلاق حملات مملكتك أو الدفاع عن قلاعك المحاصرة في معارك حصار ثلاثية الأبعاد.</p>
              </div>
              <div className="rounded-lg bg-[#0d1016] border border-white/10 p-4">
                <h4 className="font-bold text-[#e2b857] mb-1">لوحة القيادة التكتيكية المتطورة</h4>
                <p>وجّه فرقك أثناء المعركة بأوامر التقدم، الثبات، الدفاع، الهجوم، الاتباع، إعادة التشكيل، الاحتياط، الالتفاف، والتراجع مع تعيين قادة المجموعات.</p>
              </div>
              <div className="rounded-lg bg-[#0d1016] border border-white/10 p-4">
                <h4 className="font-bold text-[#e2b857] mb-1">إدارة الأراضي والتاريخ الحي</h4>
                <p>طوّر الأسوار والمخازن والأسواق والثكنات في مدنك، وعيّن الحكام لتهدئة المناطق ذات الثقافات المختلفة ومنع الثورات، وعند رحيل الملوك يتولى الورثة العرش تلقائياً.</p>
              </div>
              <div className="rounded-lg bg-[#0d1016] border border-white/10 p-4">
                <h4 className="font-bold text-[#e2b857] mb-1">الإنفنتوري ثلاثي الأبعاد والمعدات (10 خانات)</h4>
                <p>معاينة تفاعلية ثلاثية الأبعاد لشخصيتك وحصانك أثناء تغيير الخوذة والدرع والقفازات والأحذية وأربعة أسلحة والحصان والسرج، مع مقارنة الإحصائيات وحساب الوزن والسعة والظهور الفعلي في القتال.</p>
              </div>
              <div className="rounded-lg bg-[#0d1016] border border-white/10 p-4">
                <h4 className="font-bold text-[#e2b857] mb-1">المرافقون والخبراء الثمانية</h4>
                <p>وظّف من حانات المدن الطبيب الشخصي، المستشار السياسي، القائد المرافق، الحداد الخاص، التاجر، الجاسوس، الحارس الشخصي، والأدميرال؛ يقاتل الحراس والقادة إلى جانبك وينفذ الجاسوس عمليات التخريب والاستطلاع.</p>
              </div>
              <div className="rounded-lg bg-[#0d1016] border border-white/10 p-4">
                <h4 className="font-bold text-[#e2b857] mb-1">قاعة اللوردات، البطولات، والمراسيم الملكية</h4>
                <p>فاوض اللوردات لإبرام التحالفات أو شراء الأراضي بالصلح أو استمالتهم لصفك، وأقم الولائم وبطولات الفرسان ثلاثية الأبعاد، وأصدر المراسيم الملكية وأودع في البنك الملكي لتأسيس إمبراطورية عظمى.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface SettingsModalProps {
  settings: GameSettings;
  onChange: (next: GameSettings) => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({ settings, onChange, onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4">
      <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-xl bg-[#131720] border border-[#c89b3c]/40 p-4 sm:p-6 shadow-2xl space-y-4">
        <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#e2b857] flex items-center gap-2">
            <Settings className="w-5 h-5" /> إعدادات اللعبة والقتال
          </h2>
          <button onClick={onClose} className="p-1.5 rounded bg-white/5 hover:bg-white/15 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="space-y-3.5 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span>صعوبة القتال والذكاء</span>
            <div className="flex gap-1.5">
              {(
                [
                  ['normal', 'عادي'],
                  ['hard', 'صعب'],
                  ['realistic', 'واقعي قاسٍ'],
                ] as const
              ).map(([d, lbl]) => (
                <button
                  key={d}
                  onClick={() => onChange({ ...settings, combatDifficulty: d })}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    (settings.combatDifficulty || 'hard') === d
                      ? 'bg-[#c89b3c] text-[#111318]'
                      : 'bg-[#1a202c] text-[#9ba1ae]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span>المؤثرات الصوتية</span>
            <button
              onClick={() => onChange({ ...settings, soundEnabled: !settings.soundEnabled })}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                settings.soundEnabled ? 'bg-[#c89b3c] text-[#111318]' : 'bg-[#1a202c] text-[#9ba1ae]'
              }`}
            >
              {settings.soundEnabled ? 'مفعّل' : 'صامت'}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span>جودة الرسوم الثلاثية</span>
            <div className="flex gap-1.5">
              {(
                [
                  ['high', 'عالية فائقة'],
                  ['balanced', 'متوازنة (للموبايل)'],
                ] as const
              ).map(([q, lbl]) => (
                <button
                  key={q}
                  onClick={() => onChange({ ...settings, graphicsQuality: q })}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    settings.graphicsQuality === q ? 'bg-[#c89b3c] text-[#111318]' : 'bg-[#1a202c] text-[#9ba1ae]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span>أزرار اللمس للجوال</span>
            <div className="flex gap-1.5">
              {(
                [
                  ['auto', 'تلقائي'],
                  ['always', 'دائماً'],
                  ['off', 'إخفاء'],
                ] as const
              ).map(([m, lbl]) => (
                <button
                  key={m}
                  onClick={() => onChange({ ...settings, touchControlsMode: m })}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                    settings.touchControlsMode === m ? 'bg-[#c89b3c] text-[#111318]' : 'bg-[#1a202c] text-[#9ba1ae]'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

interface KingdomSelectModalProps {
  onSelect: (kingdomId: KingdomId) => void;
  onClose: () => void;
}

export const KingdomSelectModal: React.FC<KingdomSelectModalProps> = ({ onSelect, onClose }) => {
  const sample = React.useMemo(
    () =>
      createNewWorld({
        nameAr: 'مرجع',
        age: 25,
        gender: 'male',
        culture: 'imperial',
        background: 'knight',
        skinColor: '#d7a982',
        hairColor: '#2b211a',
        beardStyle: 'short',
        primaryColor: '#a93226',
        secondaryColor: '#e2b24f',
        emblem: 'eagle',
        kingdomNameAr: 'أوريليا',
        extraSkills: {},
      }),
    []
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-2 sm:p-4">
      <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col rounded-xl bg-[#131720] border border-[#c89b3c]/40 overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-4 sm:px-6 py-2.5 sm:py-4 border-b border-white/10 bg-[#0d1016]">
          <h2 className="font-display text-2xl font-bold text-[#e2b857] flex items-center gap-2">
            <Crown className="w-5 h-5" /> اختر المملكة التي تبدأ معها كقائد مرتزقة
          </h2>
          <button onClick={onClose} className="p-1.5 rounded bg-white/5 hover:bg-white/15 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-3">
          {(Object.keys(sample.kingdoms) as KingdomId[])
            .filter((k) => k !== 'player_kingdom')
            .map((kId) => {
              const k = sample.kingdoms[kId];
              return (
                <button
                  key={kId}
                  onClick={() => onSelect(kId)}
                  className="text-right rounded-xl bg-[#0d1016] hover:bg-[#19202e] border border-white/10 hover:border-[#c89b3c] p-4 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-bold text-base text-white flex items-center gap-2">
                      <span className="w-3 h-4 rounded-sm" style={{ background: k.color }} />
                      {k.nameAr}
                    </span>
                    <span className="text-xs text-[#c89b3c]">انضمام وبدء</span>
                  </div>
                  <div className="text-xs text-[#9ba1ae] mb-1">{k.rulerNameAr}</div>
                  <p className="text-xs text-[#b3ac9e] leading-relaxed">{k.descriptionAr}</p>
                </button>
              );
            })}
        </div>
      </div>
    </div>
  );
};
