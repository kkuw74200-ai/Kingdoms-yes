import React, { useState } from 'react';
import { BACKGROUNDS, CharacterCreationConfig, CULTURES } from '../data/worldData';
import { gameAudio } from '../engine/audio';
import { KingdomId, PlayerCharacter, SkillSet } from '../types/game';
import { ArrowRight, Check, Crown, Shield, Sword, User } from 'lucide-react';

interface CharacterCreatorProps {
  preselectedKingdomId?: KingdomId | null;
  onCancel: () => void;
  onStartCampaign: (config: CharacterCreationConfig) => void;
}

const SKILL_LABELS: Record<keyof SkillSet, { nameAr: string; descAr: string }> = {
  combat: { nameAr: 'القتال والمبارزة', descAr: 'يزيد ضررك في المعارك الفردية' },
  leadership: { nameAr: 'القيادة', descAr: 'يرفع معنويات الجيش وسعة القوة' },
  tactics: { nameAr: 'التكتيك العسكري', descAr: 'يزيد كفاءة التشكيلات والأجنحة' },
  trade: { nameAr: 'التجارة', descAr: 'يخفض أسعار الشراء ويرفع أرباح البيع' },
  stewardship: { nameAr: 'الإدارة والحكم', descAr: 'يرفع ضرائب المدن وأرباح الممتلكات' },
  charisma: { nameAr: 'الدبلوماسية', descAr: 'يحسّن العلاقات مع النبلاء والملوك' },
  medicine: { nameAr: 'الطب والعلاج', descAr: 'ينقذ الجرحى بعد المعارك ويسرّع الشفاء' },
  survival: { nameAr: 'البقاء والاستكشاف', descAr: 'يسرّع السفر ويقلل أثر الطقس القاسي' },
};

const EMBLEMS: { id: PlayerCharacter['banner']['emblem']; labelAr: string; symbol: string }[] = [
  { id: 'lion', labelAr: 'الأسد', symbol: '🦁' },
  { id: 'eagle', labelAr: 'العقاب', symbol: '🦅' },
  { id: 'crown', labelAr: 'التاج', symbol: '👑' },
  { id: 'crescent', labelAr: 'الهلال', symbol: '🌙' },
  { id: 'wolf', labelAr: 'الذئب', symbol: '🐺' },
  { id: 'oak', labelAr: 'السنديان', symbol: '🌳' },
  { id: 'anchor', labelAr: 'المرساة', symbol: '⚓' },
  { id: 'sword', labelAr: 'السيف', symbol: '⚔️' },
];

const BANNER_COLORS = ['#a93226', '#1e845c', '#2e4e8d', '#9c6221', '#6c3483', '#1b7f8e', '#3f4756', '#b7791f'];

export const CharacterCreator: React.FC<CharacterCreatorProps> = ({
  preselectedKingdomId,
  onCancel,
  onStartCampaign,
}) => {
  const [nameAr, setNameAr] = useState('طارق بن مروان');
  const [age, setAge] = useState(24);
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [culture, setCulture] = useState<CharacterCreationConfig['culture']>('imperial');
  const [background, setBackground] = useState<CharacterCreationConfig['background']>('knight');
  const [skinColor, setSkinColor] = useState('#d7a982');
  const [hairColor, setHairColor] = useState('#2b211a');
  const [beardStyle, setBeardStyle] = useState<'none' | 'short' | 'royal'>('short');
  const [primaryColor, setPrimaryColor] = useState('#a93226');
  const [secondaryColor, setSecondaryColor] = useState('#e2b24f');
  const [emblem, setEmblem] = useState<PlayerCharacter['banner']['emblem']>('eagle');
  const [kingdomNameAr, setKingdomNameAr] = useState('مملكة الفجر الجديد');

  const [extraSkills, setExtraSkills] = useState<Record<keyof SkillSet, number>>({
    combat: 2,
    leadership: 2,
    tactics: 1,
    trade: 0,
    stewardship: 0,
    charisma: 1,
    medicine: 0,
    survival: 0,
  });

  const usedPoints = Object.values(extraSkills).reduce((a, b) => a + b, 0);
  const maxPoints = 6;

  const adjustSkill = (key: keyof SkillSet, delta: number) => {
    gameAudio.playClick();
    setExtraSkills((prev) => {
      const nextVal = prev[key] + delta;
      if (nextVal < 0 || nextVal > 4) return prev;
      if (delta > 0 && usedPoints >= maxPoints) return prev;
      return { ...prev, [key]: nextVal };
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    gameAudio.playWarHorn();
    onStartCampaign({
      nameAr: nameAr.trim() || 'فارس مجهول',
      age,
      gender,
      culture,
      background,
      skinColor,
      hairColor,
      beardStyle,
      primaryColor,
      secondaryColor,
      emblem,
      kingdomNameAr: kingdomNameAr.trim() || 'مملكة الفجر',
      extraSkills,
      startingKingdomId: preselectedKingdomId || null,
    });
  };

  return (
    <div className="min-h-[100dvh] bg-[#0b0d11] text-[#ebe4d6] px-3 py-3 md:px-8 md:py-5 safe-area-hud">
      <form onSubmit={handleSubmit} className="max-w-7xl mx-auto">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3 mb-4">
          <div>
            <button
              type="button"
              onClick={onCancel}
              className="flex items-center gap-1.5 text-xs text-[#9ba1ae] hover:text-white mb-0.5 cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              العودة إلى القائمة الرئيسية
            </button>
            <h1 className="font-display text-xl sm:text-2xl md:text-3xl font-bold text-[#f3ead3]">
              إنشاء شخصيتك ورايتك الملكية
            </h1>
          </div>

          <button
            type="submit"
            className="flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#c89b3c] hover:bg-[#d6aa4a] text-[#111318] font-bold text-xs sm:text-sm shadow-lg cursor-pointer whitespace-nowrap"
          >
            <Check className="w-4 h-4" />
            بدء الحملة ودخول العالم
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 landscape:grid-cols-12 gap-3 md:gap-5">
          {/* Column 1: Identity & Appearance */}
          <div className="md:col-span-4 landscape:col-span-4 space-y-3 md:space-y-4">
            <section className="rounded-xl bg-[#131720] border border-white/10 p-3.5 md:p-4">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#e2b857] mb-4">
                <User className="w-4 h-4" /> الهوية والمظهر
              </h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs text-[#9ba1ae] mb-1">اسم الشخصية</label>
                  <input
                    type="text"
                    value={nameAr}
                    onChange={(e) => setNameAr(e.target.value)}
                    className="w-full rounded-lg bg-[#0d1016] border border-white/15 px-3 py-2 text-sm text-white focus:border-[#c89b3c] outline-none"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-[#9ba1ae] mb-1">العمر ({age} سنة)</label>
                    <input
                      type="range"
                      min={18}
                      max={45}
                      value={age}
                      onChange={(e) => setAge(Number(e.target.value))}
                      className="w-full accent-[#c89b3c]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-[#9ba1ae] mb-1">الجنس</label>
                    <div className="grid grid-cols-2 gap-1.5">
                      <button
                        type="button"
                        onClick={() => setGender('male')}
                        className={`py-1.5 rounded text-xs font-semibold cursor-pointer ${
                          gender === 'male' ? 'bg-[#c89b3c] text-[#111318]' : 'bg-[#1a202c] text-[#9ba1ae]'
                        }`}
                      >
                        ذكر
                      </button>
                      <button
                        type="button"
                        onClick={() => setGender('female')}
                        className={`py-1.5 rounded text-xs font-semibold cursor-pointer ${
                          gender === 'female' ? 'bg-[#c89b3c] text-[#111318]' : 'bg-[#1a202c] text-[#9ba1ae]'
                        }`}
                      >
                        أنثى
                      </button>
                    </div>
                  </div>
                </div>

                {/* Live Character Avatar Preview */}
                <div className="flex items-center gap-4 rounded-lg bg-[#0d1016] p-3 border border-white/10">
                  <svg viewBox="0 0 80 80" className="w-16 h-16 rounded-lg shrink-0" style={{ background: primaryColor }}>
                    <circle cx="40" cy="34" r="16" fill={skinColor} />
                    <path d="M23 30 Q40 12 57 30 L55 22 Q40 10 25 22 Z" fill={hairColor} />
                    {gender === 'male' && beardStyle !== 'none' && (
                      <path
                        d={beardStyle === 'royal' ? 'M26 36 Q40 58 54 36 L50 48 Q40 55 30 48 Z' : 'M28 38 Q40 50 52 38 Z'}
                        fill={hairColor}
                      />
                    )}
                    <rect x="20" y="52" width="40" height="28" rx="8" fill={secondaryColor} />
                  </svg>
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-[#9ba1ae]">البشرة:</span>
                      {['#ecc4a4', '#d7a982', '#a8764f', '#6b472e'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setSkinColor(c)}
                          className={`w-4 h-4 rounded-full border cursor-pointer ${
                            skinColor === c ? 'border-white scale-110' : 'border-transparent'
                          }`}
                          style={{ background: c }}
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-[#9ba1ae]">الشعر:</span>
                      {['#1a1715', '#4f331c', '#9c6f34', '#9ba3ad'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setHairColor(c)}
                          className={`w-4 h-4 rounded-full border cursor-pointer ${
                            hairColor === c ? 'border-white scale-110' : 'border-transparent'
                          }`}
                          style={{ background: c }}
                        />
                      ))}
                    </div>
                    {gender === 'male' && (
                      <div className="flex items-center gap-1.5">
                        {(
                          [
                            ['none', 'بدون لحية'],
                            ['short', 'قصيرة'],
                            ['royal', 'ملكية'],
                          ] as const
                        ).map(([b, lbl]) => (
                          <button
                            key={b}
                            type="button"
                            onClick={() => setBeardStyle(b)}
                            className={`px-2 py-0.5 rounded text-[11px] cursor-pointer ${
                              beardStyle === b ? 'bg-[#c89b3c] text-[#111318] font-bold' : 'bg-[#1a202c] text-[#9ba1ae]'
                            }`}
                          >
                            {lbl}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Banner & Emblem Designer */}
            <section className="rounded-xl bg-[#131720] border border-white/10 p-5">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#e2b857] mb-4">
                <Shield className="w-4 h-4" /> رايتك وشعارك
              </h2>

              <div className="flex items-center gap-4 mb-4">
                <div
                  className="w-16 h-20 rounded-b-full border-2 flex items-center justify-center text-2xl shadow-lg shrink-0"
                  style={{ background: primaryColor, borderColor: secondaryColor }}
                >
                  {EMBLEMS.find((em) => em.id === emblem)?.symbol}
                </div>
                <div className="flex-1">
                  <label className="block text-xs text-[#9ba1ae] mb-1">اسم مملكتك المستقبلية</label>
                  <input
                    type="text"
                    value={kingdomNameAr}
                    onChange={(e) => setKingdomNameAr(e.target.value)}
                    className="w-full rounded-lg bg-[#0d1016] border border-white/15 px-3 py-2 text-sm text-white focus:border-[#c89b3c] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5 mb-3">
                {EMBLEMS.map((em) => (
                  <button
                    key={em.id}
                    type="button"
                    onClick={() => setEmblem(em.id)}
                    className={`py-1.5 rounded text-xs flex items-center justify-center gap-1 cursor-pointer ${
                      emblem === em.id
                        ? 'bg-[#c89b3c] text-[#111318] font-bold'
                        : 'bg-[#1a202c] text-[#c7c1b3] hover:bg-[#242c3d]'
                    }`}
                  >
                    <span>{em.symbol}</span>
                    <span>{em.labelAr}</span>
                  </button>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-xs text-[#9ba1ae]">لون الراية:</span>
                <div className="flex items-center gap-1.5">
                  {BANNER_COLORS.map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setPrimaryColor(col)}
                      className={`w-5 h-5 rounded border cursor-pointer ${
                        primaryColor === col ? 'border-white scale-110' : 'border-white/20'
                      }`}
                      style={{ background: col }}
                    />
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Column 2: Culture & Background */}
          <div className="md:col-span-4 landscape:col-span-4 space-y-3 md:space-y-4">
            <section className="rounded-xl bg-[#131720] border border-white/10 p-3.5 md:p-4">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#e2b857] mb-3">
                <Crown className="w-4 h-4" /> الثقافة والأصل
              </h2>
              <div className="grid grid-cols-1 gap-2 max-h-[220px] overflow-y-auto pl-1">
                {CULTURES.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      gameAudio.playClick();
                      setCulture(c.id);
                    }}
                    className={`text-right rounded-lg p-3 border transition-colors cursor-pointer ${
                      culture === c.id
                        ? 'bg-[#c89b3c]/15 border-[#c89b3c] text-white'
                        : 'bg-[#0d1016] border-white/10 text-[#c7c1b3] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between text-sm font-bold">
                      <span>{c.nameAr}</span>
                      <span className="text-[11px] text-[#9ba1ae] font-normal">{c.kingdomHintAr}</span>
                    </div>
                    <div className="text-xs text-[#e2b857] mt-0.5">{c.bonusAr}</div>
                  </button>
                ))}
              </div>
            </section>

            <section className="rounded-xl bg-[#131720] border border-white/10 p-5">
              <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#e2b857] mb-3">
                <Sword className="w-4 h-4" /> خلفيتك الاجتماعية
              </h2>
              <div className="space-y-2">
                {BACKGROUNDS.map((bg) => (
                  <button
                    key={bg.id}
                    type="button"
                    onClick={() => {
                      gameAudio.playClick();
                      setBackground(bg.id);
                    }}
                    className={`w-full text-right rounded-lg p-3 border transition-colors cursor-pointer ${
                      background === bg.id
                        ? 'bg-[#c89b3c]/15 border-[#c89b3c] text-white'
                        : 'bg-[#0d1016] border-white/10 text-[#c7c1b3] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center justify-between font-bold text-sm">
                      <span>{bg.nameAr}</span>
                      <span className="text-xs text-[#e2b857] tabular-nums">{bg.startGold} دينار</span>
                    </div>
                    <p className="text-xs text-[#9ba1ae] mt-1">{bg.summaryAr}</p>
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* Column 3: Initial Skills */}
          <div className="md:col-span-4 landscape:col-span-4">
            <section className="rounded-xl bg-[#131720] border border-white/10 p-3.5 md:p-4 h-full flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-lg font-bold text-[#e2b857]">المهارات الأولية</h2>
                  <span className="text-xs font-semibold text-[#f3ead3] tabular-nums">
                    المتبقي: {maxPoints - usedPoints} نقاط
                  </span>
                </div>

                <div className="space-y-2.5">
                  {(Object.keys(SKILL_LABELS) as Array<keyof SkillSet>).map((sk) => (
                    <div
                      key={sk}
                      className="flex items-center justify-between gap-3 rounded-lg bg-[#0d1016] border border-white/10 px-3 py-2.5"
                    >
                      <div>
                        <div className="text-sm font-semibold text-[#f3ead3]">{SKILL_LABELS[sk].nameAr}</div>
                        <div className="text-[11px] text-[#9ba1ae]">{SKILL_LABELS[sk].descAr}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 tabular-nums">
                        <button
                          type="button"
                          onClick={() => adjustSkill(sk, -1)}
                          className="w-7 h-7 rounded bg-[#1d2330] hover:bg-[#2a3345] text-sm font-bold cursor-pointer"
                        >
                          -
                        </button>
                        <span className="w-5 text-center text-sm font-bold text-[#e2b857]">
                          +{extraSkills[sk]}
                        </span>
                        <button
                          type="button"
                          onClick={() => adjustSkill(sk, 1)}
                          className="w-7 h-7 rounded bg-[#1d2330] hover:bg-[#2a3345] text-sm font-bold cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-white/10 text-xs text-[#9ba1ae]">
                ملاحظة: تبدأ بمعدات بسيطة ومؤن تكفي لأيامك الأولى. يمكنك ترقية أسلحتك وشراء الخيول وتجنيد الجنود داخل المدن.
              </div>
            </section>
          </div>
        </div>
      </form>
    </div>
  );
};
