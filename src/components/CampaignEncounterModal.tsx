import React from 'react';
import { armyPowerScore, totalArmyCount } from '../data/worldData';
import { gameAudio } from '../engine/audio';
import { ActiveBattleContext, GameWorldState } from '../types/game';
import { Shield, Skull, Sword, Users, X } from 'lucide-react';

interface CampaignEncounterModalProps {
  world: GameWorldState;
  context: ActiveBattleContext;
  onClose: () => void;
  onStartDeployment: (context: ActiveBattleContext) => void;
  onSendTroops: (context: ActiveBattleContext) => void;
  onTryEscape: (context: ActiveBattleContext) => void;
  onSurrender: () => void;
}

export const CampaignEncounterModal: React.FC<CampaignEncounterModalProps> = ({
  world,
  context,
  onClose,
  onStartDeployment,
  onSendTroops,
  onTryEscape,
  onSurrender,
}) => {
  const { player } = world;
  const pTotal = totalArmyCount(player.army);
  const pPower = armyPowerScore(player.army);
  const eTotal = totalArmyCount(context.enemyArmy);
  const ePower = armyPowerScore(context.enemyArmy);

  const enemyKingdom = context.enemyKingdomId ? world.kingdoms[context.enemyKingdomId] : null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6">
      <div className="w-full max-w-2xl max-h-[92dvh] flex flex-col rounded-2xl bg-[#131720] border border-[#c89b3c]/50 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-[#0d1016]">
          <div>
            <div className="text-xs text-[#c89b3c] font-semibold">مواجهة عسكرية مباشرة في الميدان</div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white">الاصطدام بالخصم والعدو</h2>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg bg-white/5 hover:bg-white/15 cursor-pointer">
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Player Army Box */}
            <div className="rounded-xl bg-[#0d1016] border border-emerald-500/35 p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-lg border-2 flex items-center justify-center text-xl font-bold text-white"
                  style={{ background: player.banner.primaryColor, borderColor: player.banner.secondaryColor }}
                >
                  {player.nameAr.slice(0, 1)}
                </div>
                <div>
                  <div className="text-xs text-emerald-400 font-bold">قواتك (الجيش المعسكر)</div>
                  <h3 className="font-display text-lg font-bold text-white">{player.nameAr}</h3>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs bg-white/5 rounded-lg p-2.5 tabular-nums">
                <div>
                  <span className="text-[#9ba1ae] block">المقاتلون</span>
                  <span className="font-bold text-white text-sm">{pTotal} جندي</span>
                </div>
                <div>
                  <span className="text-[#9ba1ae] block">القوة القتالية</span>
                  <span className="font-bold text-[#c89b3c] text-sm">{pPower}</span>
                </div>
              </div>
            </div>

            {/* Enemy Army Box */}
            <div className="rounded-xl bg-[#0d1016] border border-rose-500/35 p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-lg border-2 border-rose-500/50 bg-rose-950/50 flex items-center justify-center text-xl font-bold text-rose-300">
                  <Skull className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs text-rose-400 font-bold">{enemyKingdom?.nameAr || 'طرف معادٍ / قطاع طرق'}</div>
                  <h3 className="font-display text-lg font-bold text-white">{context.enemyNameAr}</h3>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs bg-white/5 rounded-lg p-2.5 tabular-nums">
                <div>
                  <span className="text-[#9ba1ae] block">المقاتلون</span>
                  <span className="font-bold text-white text-sm">{eTotal} جندي</span>
                </div>
                <div>
                  <span className="text-[#9ba1ae] block">القوة القتالية</span>
                  <span className="font-bold text-rose-400 text-sm">{ePower}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-[#181d28] border border-white/10 p-4 text-xs text-[#c7c1b3] space-y-1.5 leading-relaxed">
            <div className="font-bold text-[#e2b857]">خيارات القيادة العسكرية:</div>
            <p>• <strong>Attack (الهجوم المباشر):</strong> ينتقل بك إلى شاشة تجهيز المعركة (Battle Deployment) لتوزيع فرقك واختيار تشكيلاتك قبل بدء المعركة ثلاثية الأبعاد.</p>
            <p>• <strong>Send Troops (إرسال الجنود):</strong> يحاكي المعركة تلقائياً بناءً على قوة الجيشين وخبرتك العسكرية ويمنحك الغنائم فوراً.</p>
            <p>• <strong>Try to Get Away (الهروب):</strong> يحاول جيشك الانسحاب بناءً على سرعة حركتك ومهارة التكتيك.</p>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              onClick={() => {
                gameAudio.playWarHorn();
                onStartDeployment(context);
              }}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-rose-700 hover:bg-rose-600 text-white font-bold text-sm cursor-pointer shadow-lg"
            >
              <Sword className="w-4 h-4" />
              الهجوم والدخول لتجهيز المعركة (Attack!)
            </button>
            <button
              onClick={() => {
                gameAudio.playCoins();
                onSendTroops(context);
              }}
              className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#c89b3c] hover:bg-[#d8ab4a] text-[#111318] font-bold text-sm cursor-pointer shadow-lg"
            >
              <Shield className="w-4 h-4" />
              إرسال الجنود ومحاكاة المعركة (Send Troops)
            </button>
            <button
              onClick={() => {
                gameAudio.playClick();
                onTryEscape(context);
              }}
              className="py-2.5 px-4 rounded-xl bg-[#1d2533] hover:bg-[#2a364a] text-[#e2b857] font-semibold text-xs cursor-pointer"
            >
              محاولة الهروب (Try to Get Away)
            </button>
            <button
              onClick={() => {
                gameAudio.playClick();
                onSurrender();
              }}
              className="py-2.5 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-xs text-[#9ba1ae] cursor-pointer"
            >
              الاستسلام (Surrender)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
