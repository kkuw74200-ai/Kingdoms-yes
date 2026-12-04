import React from 'react';
import { BookOpen, Crown, Maximize2, Minimize2, Play, RotateCcw, Settings, Shield } from 'lucide-react';
import { gameAudio } from '../engine/audio';

interface MainMenuProps {
  hasSave: boolean;
  isFullscreen?: boolean;
  onToggleFullscreen?: () => void;
  onNewCampaign: () => void;
  onContinue: () => void;
  onSelectKingdom: () => void;
  onOpenEncyclopedia: () => void;
  onOpenSettings: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  hasSave,
  isFullscreen = false,
  onToggleFullscreen,
  onNewCampaign,
  onContinue,
  onSelectKingdom,
  onOpenEncyclopedia,
  onOpenSettings,
}) => {
  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-hidden overflow-y-auto bg-[#0b0d11] flex flex-col justify-between safe-area-hud">
      {/* Full-bleed Medieval Panorama Backdrop */}
      <div className="absolute inset-0">
        <img
          src="/src/assets/images/menu_medieval_panorama_1796240696958.jpg"
          alt="عصر الممالك - قلعة وفرسان"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-l from-[#0b0d11]/95 via-[#0b0d11]/75 to-[#0b0d11]/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0b0d11] via-transparent to-[#0b0d11]/60" />
      </div>

      {/* Main Content Layout: 2-Column in Landscape & Desktop */}
      <div className="relative z-10 flex-1 flex items-center px-4 py-3 sm:px-8 sm:py-5 md:px-14 md:py-8 max-w-7xl mx-auto w-full">
        <div className="w-full grid grid-cols-1 md:grid-cols-12 landscape:grid-cols-12 items-center gap-4 md:gap-8 landscape:gap-5">
          {/* Brand & Lore Column */}
          <div className="md:col-span-7 landscape:col-span-7">
            <p className="text-[11px] sm:text-xs md:text-sm font-medium tracking-wide text-[#c89b3c] mb-1.5">
              عالم مفتوح · 8 ممالك متصارعة · معارك وحصارات ثلاثية الأبعاد
            </p>
            <h1 className="font-display text-2xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-[#f4ecdb] leading-tight mb-2 [text-wrap:balance]">
              MEDIEVAL KINGDOMS
              <span className="block text-base sm:text-xl md:text-3xl text-[#d9b25f] mt-1">
                عصر الممالك — من فارس مجهول إلى إمبراطور عظيم
              </span>
            </h1>
            <p className="text-xs sm:text-sm md:text-base text-[#b8b2a4] leading-relaxed max-w-lg line-clamp-3 md:line-clamp-none">
              ابدأ بفرقة صغيرة وزاد قليل في عالم حي تتغير فيه الحدود والحروب باستمرار. قُد جيوشك بنفسك في ساحة المعركة، تاجر بالقوافل، حاصر القلاع، وتزوّج لبناء سلالة تحكم القارة.
            </p>
          </div>

          {/* Primary Actions Column */}
          <div className="md:col-span-5 landscape:col-span-5 flex flex-col gap-2 sm:gap-2.5 w-full max-w-sm md:mr-auto landscape:mr-auto">
            {hasSave && (
              <button
                onClick={() => {
                  gameAudio.playClick();
                  onContinue();
                }}
                className="flex items-center justify-between px-4 py-2.5 sm:px-5 sm:py-3 rounded-lg bg-[#c89b3c] hover:bg-[#d8ab4a] text-[#111318] font-bold text-sm sm:text-base shadow-lg transition-transform active:scale-[0.99] cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5" />
                  متابعة الحملة المحفوظة
                </span>
                <span className="text-[11px] opacity-75">جاهز</span>
              </button>
            )}

            <button
              onClick={() => {
                gameAudio.playClick();
                onNewCampaign();
              }}
              className={`flex items-center justify-between px-4 py-2.5 sm:px-5 sm:py-3 rounded-lg font-bold text-sm sm:text-base transition-transform active:scale-[0.99] cursor-pointer ${
                hasSave
                  ? 'bg-[#191e28]/95 hover:bg-[#242b3a] text-[#f3ead3] border border-[#c89b3c]/40'
                  : 'bg-[#c89b3c] hover:bg-[#d8ab4a] text-[#111318] shadow-lg'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Play className="w-4 h-4 sm:w-5 sm:h-5" />
                حملة جديدة
              </span>
              <span className="text-[11px] opacity-75">إنشاء شخصية</span>
            </button>

            <button
              onClick={() => {
                gameAudio.playClick();
                onSelectKingdom();
              }}
              className="flex items-center justify-between px-4 py-2 sm:px-5 sm:py-2.5 rounded-lg bg-[#161a23]/90 hover:bg-[#202634] text-[#ebe4d6] border border-white/10 font-semibold text-xs sm:text-sm cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <Crown className="w-4 h-4 text-[#c89b3c]" />
                اختيار المملكة
              </span>
              <span className="text-[11px] text-[#9ba1ae]">8 ممالك</span>
            </button>

            <div className="grid grid-cols-3 gap-1.5 sm:gap-2 pt-0.5">
              <button
                onClick={() => {
                  gameAudio.playClick();
                  onOpenEncyclopedia();
                }}
                className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-[#141821]/90 hover:bg-[#1e2431] text-[#d8d1c3] border border-white/10 text-[11px] sm:text-xs font-medium cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#c89b3c]" />
                الموسوعة
              </button>
              <button
                onClick={() => {
                  gameAudio.playClick();
                  onOpenSettings();
                }}
                className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-[#141821]/90 hover:bg-[#1e2431] text-[#d8d1c3] border border-white/10 text-[11px] sm:text-xs font-medium cursor-pointer"
              >
                <Settings className="w-3.5 h-3.5 text-[#c89b3c]" />
                الإعدادات
              </button>
              {onToggleFullscreen && (
                <button
                  onClick={() => {
                    gameAudio.playClick();
                    onToggleFullscreen();
                  }}
                  className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-[#141821]/90 hover:bg-[#1e2431] text-[#e2b857] border border-[#c89b3c]/30 text-[11px] sm:text-xs font-medium cursor-pointer whitespace-nowrap"
                >
                  {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
                  {isFullscreen ? 'إنهاء الكامل' : 'وضع أفقي'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Subtle Bottom Lore Strip */}
      <footer className="relative z-10 border-t border-white/10 bg-[#0b0d11]/85 px-4 py-2 sm:px-6 sm:py-3 text-[11px] sm:text-xs text-[#9ba1ae] flex flex-wrap items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2">
          <Shield className="w-3.5 h-3.5 text-[#c89b3c]" />
          <span>مُحسّن للعب الأفقي على الجوال والكمبيوتر</span>
        </div>
        <div className="flex items-center gap-3">
          <span>24 مدينة وقلعة وقرية</span>
          <span aria-hidden="true">·</span>
          <span>قتال مهارات وصد ومراوغة</span>
          <span aria-hidden="true">·</span>
          <span>اقتصاد ودبلوماسية ووراثة</span>
        </div>
      </footer>
    </div>
  );
};
