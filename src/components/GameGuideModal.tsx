import React, { useState } from 'react';
import { BookOpen, Shield, Sword, Coins, Users, Crown, AlertTriangle, TrendingUp, X, CheckCircle2 } from 'lucide-react';

interface GameGuideModalProps {
  onClose: () => void;
}

export const GameGuideModal: React.FC<GameGuideModalProps> = ({ onClose }) => {
  const [activeCategory, setActiveCategory] = useState<'basics' | 'weaknesses' | 'progression' | 'combat'>('basics');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 sm:p-4 font-sans text-right rtl">
      <div className="w-full max-w-4xl max-h-[92dvh] flex flex-col rounded-xl bg-[#131720] border border-[#c89b3c]/50 overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 bg-[#0d1016] border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-[#c89b3c]/20 text-[#e2b857] border border-[#c89b3c]/40">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-[#f4ecdb]">دليل اللعبة الشامل وأسرار التطور</h2>
              <p className="text-xs text-[#c89b3c]">كيف تلعب، تتجنب نقاط الضعف، وتصبح إمبراطوراً عظيماً</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-[#9ba1ae] hover:text-white cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 px-6 py-3 bg-[#10141d] border-b border-white/10">
          {[
            ['basics', 'كيفية اللعب والتحكم', BookOpen],
            ['weaknesses', 'نقاط الضعف والأخطاء الشائعة', AlertTriangle],
            ['progression', 'دليل التطوير وبناء الإمبراطورية', TrendingUp],
            ['combat', 'تكتيكات القتال والحروب', Sword],
          ].map(([id, label, Icon]: any) => (
            <button
              key={id}
              onClick={() => setActiveCategory(id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold cursor-pointer transition-all ${
                activeCategory === id
                  ? 'bg-[#c89b3c] text-[#111318] shadow-lg'
                  : 'bg-[#1a202c] text-[#c7c1b3] hover:bg-[#252c3d]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-[#dcd6cb]">
          {activeCategory === 'basics' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#0d1016] border border-white/10 p-5 space-y-3">
                <h3 className="text-lg font-bold text-[#e2b857] flex items-center gap-2">
                  <Crown className="w-5 h-5" /> 1. نظرة عامة على أسلوب اللعب
                </h3>
                <p className="text-sm leading-relaxed text-[#c7c1b3]">
                  لعبة <strong>MEDIEVAL KINGDOMS</strong> تضعك في عالم مفتوح ضخم مستوحى من عمق عصر الممالك والحروب الاستراتيجية (Bannerlord). تبدأ كمغامر مجهول وتتدرج في الرتب:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
                  <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                    <div className="font-bold text-[#c89b3c] text-xs">1. البداية (Wanderer)</div>
                    <div className="text-xs text-[#9ba1ae] mt-1">تتجول بحصانك، تصطاد قطاع الطرق، وتجمع الدنانير والتجارة.</div>
                  </div>
                  <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                    <div className="font-bold text-[#c89b3c] text-xs">2. الولاء (Vassal)</div>
                    <div className="text-xs text-[#9ba1ae] mt-1">تنضم لمملكة كنبيل، تقود الجيوش، وتحصل على قلاع ومقاطعات.</div>
                  </div>
                  <div className="p-3 rounded-lg bg-white/5 border border-white/10">
                    <div className="font-bold text-[#c89b3c] text-xs">3. العرش (King / Emperor)</div>
                    <div className="text-xs text-[#9ba1ae] mt-1">تعلن استقلال مملكتك وتوحد القارات تحت رايتك الإمبراطورية.</div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-[#0d1016] border border-white/10 p-5 space-y-3">
                <h3 className="text-lg font-bold text-[#e2b857] flex items-center gap-2">
                  <Coins className="w-5 h-5" /> 2. الاقتصاد والمؤن اليومية
                </h3>
                <p className="text-sm leading-relaxed text-[#c7c1b3]">
                  جيشك يحتاج إلى طعام وماء ومرتبات يومية! إذا نفد الطعام، سيهرب الجنود وتنهار معنوياتهم. احرص دائماً على:
                </p>
                <ul className="list-disc list-inside text-xs space-y-1.5 text-[#c7c1b3] pr-2">
                  <li>شراء الحبوب واللحوم من أسواق المدن بأسعار رخيصة وبيعها في المدن البعيدة بربح.</li>
                  <li>امتلاك متاجر أو ورش أو أراضٍ زراعية تدر عليك دخلاً ذهبياً يومياً مستقراً.</li>
                  <li>إيداع الفائض في الخزينة والبنك الملكي لحماية ثروتك من الضرائب والخسائر الفادحة.</li>
                </ul>
              </div>
            </div>
          )}

          {activeCategory === 'weaknesses' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#0d1016] border border-rose-500/30 p-5 space-y-3">
                <h3 className="text-lg font-bold text-rose-400 flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-rose-400" /> أبرز نقاط الضعف والأخطاء القاتلة (وكيف تتجنبها)
                </h3>
                <div className="space-y-3 text-xs sm:text-sm">
                  <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20">
                    <div className="font-bold text-rose-300 mb-1">❌ الخطأ 1: توظيف عدد هائل من الجنود دون دخل كافٍ</div>
                    <div className="text-[#c7c1b3] leading-relaxed">
                      <strong>الحل:</strong> مرتبات الجنود والمؤن ستستنزف ذهبك في أيام معدودة. ابدأ بعدد صغير من الجنود النخبة، وافتح متاجر وورشاً قبل توسيع جيشك.
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20">
                    <div className="font-bold text-rose-300 mb-1">❌ الخطأ 2: الدخول في حرب مع مملكتين في وقت واحد</div>
                    <div className="text-[#c7c1b3] leading-relaxed">
                      <strong>الحل:</strong> حافظ على علاقات دبلوماسية متوازنة، وعقّد تحالفات مع الممالك القوية قبل إعلان الحرب على عدوك لكي لا تحاصرك جيوش الأعداء من كل حدب وصوب.
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20">
                    <div className="font-bold text-rose-300 mb-1">❌ الخطأ 3: تجاهل معنويات الجيش وصحة القائد</div>
                    <div className="text-[#c7c1b3] leading-relaxed">
                      <strong>الحل:</strong> راقب خط المؤن (طعام وماء). إذا انخفضت المعنويات دون 30%، سيمرد الجنود. نم في المدن أو المعسكرات وامنحهم أوقات راحة وغذاء متنوع.
                    </div>
                  </div>

                  <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20">
                    <div className="font-bold text-rose-300 mb-1">❌ الخطأ 4: إهمال المرافقين الثمانية</div>
                    <div className="text-[#c7c1b3] leading-relaxed">
                      <strong>الحل:</strong> وجود طبيب شخصي، حداد، ومستشار في فريقك يرفع كفاءة جيشك وعلاج الجرحى واستطلاع المدن بشكل جذري. لا تحارب بمفردك!
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeCategory === 'progression' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#0d1016] border border-white/10 p-5 space-y-3">
                <h3 className="text-lg font-bold text-[#e2b857] flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" /> كيف تطور نفسك وتصبح إمبراطوراً؟ (خطوات الصعود)
                </h3>
                <div className="space-y-3 text-xs sm:text-sm text-[#c7c1b3]">
                  <div className="flex items-start gap-3 p-3 rounded-lg bg-white/5 border border-white/10">
                    <span className="w-6 h-6 rounded-full bg-[#c89b3c] text-[#111318] flex items-center justify-center font-bold shrink-0">1</span>
                    <div>
                      <strong className="text-white">المرحلة الأولى: جمع المال والعتاد</strong>
                      <p className="mt-1">صطاد قطاع الطرق الصغار، تاجر بالحبوب والحديد بين المدن، واشترِ درعاً وخوذة من الحداد لترفع قدراتك القتالية.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-lg bg-white/5 border border-white/10">
                    <span className="w-6 h-6 rounded-full bg-[#c89b3c] text-[#111318] flex items-center justify-center font-bold shrink-0">2</span>
                    <div>
                      <strong className="text-white">المرحلة الثانية: بناء جيش وتوظيف المرافقين</strong>
                      <p className="mt-1">جنّد المشاة والفرسان من القرى، ودرّبهم بانتظام. زُر حانات المدن لتعيين المرافقين الثمانية (الطبيب، الجاسوس، الحداد، القائد).</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-lg bg-white/5 border border-white/10">
                    <span className="w-6 h-6 rounded-full bg-[#c89b3c] text-[#111318] flex items-center justify-center font-bold shrink-0">3</span>
                    <div>
                      <strong className="text-white">المرحلة الثالثة: الانضمام لمملكة واكتساب الإقطاعيات</strong>
                      <p className="mt-1">تعهّد بالولاء لملك قوي، شارك في حروبه، واطلب إقطاعية (قلعة أو قرية) لتصبح نبيلًا تابعًا تملك دخلاً وجيشاً رسمياً.</p>
                    </div>
                  </div>

                  <div className="flex items-start gap-3 p-3 rounded-lg bg-white/5 border border-white/10">
                    <span className="w-6 h-6 rounded-full bg-[#c89b3c] text-[#111318] flex items-center justify-center font-bold shrink-0">4</span>
                    <div>
                      <strong className="text-white">المرحلة الرابعة: إعلان الاستقلال والإمبراطورية العظمى</strong>
                      <p className="mt-1">بعد تكوين ثروة ضخمة وجيش لا يقهر، أعلن استقلالك، توّج نفسك إمبراطوراً، وأصدر المراسيم الملكية لتوحيد الممالك الثماني!</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeCategory === 'combat' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#0d1016] border border-white/10 p-5 space-y-3">
                <h3 className="text-lg font-bold text-[#e2b857] flex items-center gap-2">
                  <Sword className="w-5 h-5" /> أسرار المعارك وتوزيع التشكيلات
                </h3>
                <p className="text-sm leading-relaxed text-[#c7c1b3]">
                  القتال في لعبة MEDIEVAL KINGDOMS ليس عشوائياً، بل يعتمد على التكتيك العسكري تماماً مثل Bannerlord:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                  <div className="p-3 rounded-lg bg-white/5 border border-white/10 space-y-1.5">
                    <div className="font-bold text-[#c89b3c]">التشكيلات المتقدمة</div>
                    <div className="text-[#c7c1b3]">وزّع المشاة في المقدمة لحماية الرماة، وضع الفرسان على الأجنحة لتنفيذ هجمات الالتفاف السريعة على رماة العدو.</div>
                  </div>
                  <div className="p-3 rounded-lg bg-white/5 border border-white/10 space-y-1.5">
                    <div className="font-bold text-[#c89b3c]">خيارات المواجهة</div>
                    <div className="text-[#c7c1b3]">يمكنك خوض المعركة بنفسك ثلاثية الأبعاد (للحصول على غنائم كاملة)، أو إرسال جنودك للمعركة السريعة، أو محاولة الهروب إذا كان جيش العدو ضخماً.</div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-[#0d1016] border-t border-white/10 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 rounded-lg bg-[#c89b3c] hover:bg-[#d4a849] text-[#111318] font-bold text-sm cursor-pointer transition-colors shadow-lg"
          >
            فهمت، العب الآن
          </button>
        </div>
      </div>
    </div>
  );
};
