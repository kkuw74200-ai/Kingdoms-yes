import React, { useState } from 'react';
import { totalArmyCount } from '../data/worldData';
import { gameAudio } from '../engine/audio';
import { ActiveBattleContext, FormationType, GameWorldState, SquadAssignment } from '../types/game';
import { Shield, Sparkles, Sword, Users, X } from 'lucide-react';

interface BattleDeploymentModalProps {
  world: GameWorldState;
  context: ActiveBattleContext;
  onClose: () => void;
  onReadyBattle: (updatedSquads: SquadAssignment[]) => void;
}

export const BattleDeploymentModal: React.FC<BattleDeploymentModalProps> = ({
  world,
  context,
  onClose,
  onReadyBattle,
}) => {
  const { player } = world;
  const [squads, setSquads] = useState<SquadAssignment[]>([...player.squads]);
  const [selectedSquadId, setSelectedSquadId] = useState<string>(squads[0]?.id || 'sq_inf');

  const activeSquad = squads.find((s) => s.id === selectedSquadId) || squads[0];

  const myKingdomId = player.allegianceKingdomId || 'player_kingdom';
  const commanderOptions = [
    { id: '', label: 'قيادة شخصية مباشرة' },
    ...player.family.map((f) => ({ id: f.id, label: `${f.nameAr} (${f.relationAr})` })),
    ...(world.companions || [])
      .filter((c) => c.isHired)
      .map((c) => ({ id: c.id, label: `${c.nameAr} (${c.roleLabelAr})` })),
    ...Object.values(world.lords)
      .filter((l) => l.kingdomId === myKingdomId && !l.isPrisoner)
      .map((l) => ({ id: l.id, label: `${l.nameAr} (${l.titleAr})` })),
  ];

  const squadRomanLabels = ['I. المشاة', 'II. الرماة', 'III. الفرسان', 'IV. الاحتياط', 'V. الحرس', 'VI. الميمنة', 'VII. الميسرة', 'VIII. مخصص'];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-2 sm:p-5">
      <div className="w-full max-w-4xl max-h-[94dvh] flex flex-col rounded-2xl bg-[#11151e] border border-[#c89b3c]/50 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10 bg-[#0d1016]">
          <div>
            <div className="text-xs text-[#c89b3c] font-semibold">تجهيز المعركة وتوزيع القوات · Bannerlord Tactical Deployment</div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">ساحة المعركة قبل الاشتباك ({context.enemyNameAr})</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 cursor-pointer">
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {/* Tactical Overhead Preview Map Box */}
          <div className="relative rounded-xl overflow-hidden border border-[#c89b3c]/30 bg-[#0a1420] h-48 sm:h-56 flex items-center justify-center">
            <div className="absolute inset-0 bg-[radial-gradient(#1f2f48_1px,transparent_1px)] [background-size:16px_16px] opacity-40" />
            <div className="relative z-10 text-center space-y-2 p-4">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#131b2e] border border-sky-400/30 text-xs font-bold text-sky-300">
                <Sword className="w-3.5 h-3.5" /> المنظور التكتيكي العلوي لساحة المعركة
              </div>
              <div className="text-xs text-[#9ba1ae]">
                إجمالي جيشك: <span className="text-[#c89b3c] font-bold">{totalArmyCount(player.army)} مقاتل</span> موزعين على تشكيلات الميدان
              </div>
            </div>
            {/* Enemy Banner indicator top */}
            <div className="absolute top-3 left-4 px-3 py-1 rounded bg-rose-950/80 border border-rose-500/40 text-[11px] font-bold text-rose-200">
              قوات العدو (في الجهة المقابلة)
            </div>
            {/* Player Banner indicator bottom */}
            <div className="absolute bottom-3 right-4 px-3 py-1 rounded bg-emerald-950/80 border border-emerald-500/40 text-[11px] font-bold text-emerald-200">
              موقع تمركز جيشك وقادتك
            </div>
          </div>

          {/* 8 Squads Selection & Configuration Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Squads List */}
            <div className="rounded-xl bg-[#0d1016] border border-white/10 p-4 space-y-2">
              <div className="text-xs font-bold text-[#e2b857] mb-2">تشكيلات الجيش الثماني</div>
              <div className="space-y-1.5">
                {squads.map((sq, idx) => {
                  const isSelected = sq.id === activeSquad?.id;
                  return (
                    <button
                      key={sq.id}
                      onClick={() => {
                        gameAudio.playClick();
                        setSelectedSquadId(sq.id);
                      }}
                      className={`w-full text-right px-3 py-2.5 rounded-lg text-xs font-bold cursor-pointer flex items-center justify-between transition-colors ${
                        isSelected
                          ? 'bg-[#c89b3c] text-[#111318]'
                          : 'bg-[#161c28] text-[#c7c1b3] hover:text-white hover:bg-[#1f283a]'
                      }`}
                    >
                      <span>{squadRomanLabels[idx] || sq.nameAr}</span>
                      <span className={`text-[11px] px-2 py-0.5 rounded ${isSelected ? 'bg-black/20 text-[#111318]' : 'bg-white/10 text-[#9ba1ae]'}`}>
                        {sq.wing}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Squad Settings */}
            {activeSquad && (
              <div className="md:col-span-2 rounded-xl bg-[#0d1016] border border-white/10 p-5 space-y-4">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h3 className="font-display text-lg font-bold text-white">إعدادات فرقة: {activeSquad.nameAr}</h3>
                  <span className="text-xs text-[#c89b3c]">الجناح: {activeSquad.wing}</span>
                </div>

                <div className="space-y-3 text-xs">
                  <div>
                    <span className="text-[#9ba1ae] block mb-1">اسم الفرقة:</span>
                    <input
                      type="text"
                      value={activeSquad.nameAr}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSquads((prev) =>
                          prev.map((s) => (s.id === activeSquad.id ? { ...s, nameAr: val } : s))
                        );
                      }}
                      className="w-full rounded bg-[#161c28] border border-white/15 px-3 py-2 text-white"
                    />
                  </div>

                  <div>
                    <span className="text-[#9ba1ae] block mb-1">التشكيل القتالي لـ {activeSquad.nameAr}:</span>
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          ['line', 'الخط المستقيم'],
                          ['square', 'المربع المدرع'],
                          ['circle', 'الدائرة الدفاعية'],
                          ['archers', 'صف الرماة'],
                          ['cavalry', 'وتد الفرسان'],
                          ['reserve', 'الاحتياط الخلفي'],
                        ] as Array<[FormationType, string]>
                      ).map(([fmt, lbl]) => (
                        <button
                          key={fmt}
                          onClick={() => {
                            gameAudio.playClick();
                            setSquads((prev) =>
                              prev.map((s) => (s.id === activeSquad.id ? { ...s, formation: fmt } : s))
                            );
                          }}
                          className={`py-2 px-2.5 rounded text-xs font-bold cursor-pointer ${
                            activeSquad.formation === fmt
                              ? 'bg-[#c89b3c] text-[#111318]'
                              : 'bg-[#161c28] text-[#9ba1ae] hover:text-white'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-[#9ba1ae] block mb-1">تعيين قائد للفرقة (من المرافقين أو النبلاء):</span>
                    <select
                      value={activeSquad.commanderId || ''}
                      onChange={(e) => {
                        const cmdId = e.target.value || null;
                        setSquads((prev) =>
                          prev.map((s) => (s.id === activeSquad.id ? { ...s, commanderId: cmdId } : s))
                        );
                      }}
                      className="w-full rounded bg-[#161c28] border border-white/15 px-3 py-2 text-white"
                    >
                      {commanderOptions.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons: Ready & Reset */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
            <button
              onClick={() => {
                gameAudio.playClick();
                setSquads([...player.squads]);
              }}
              className="py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-[#9ba1ae] cursor-pointer"
            >
              إعادة التعيين الافتراضي (Reset)
            </button>
            <button
              onClick={() => {
                gameAudio.playWarHorn();
                onReadyBattle(squads);
              }}
              className="flex items-center gap-2 py-3 px-8 rounded-xl bg-[#c89b3c] hover:bg-[#d8ab4a] text-[#111318] font-bold text-sm cursor-pointer shadow-xl"
            >
              <Sparkles className="w-4 h-4" />
              جاهز للقتال وبدء المعركة (Ready!)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
