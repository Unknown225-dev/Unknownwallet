import { useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Briefcase,
  CheckSquare,
  Coins,
  Gamepad2,
  HeartHandshake,
  HelpCircle,
  Info,
  Mail,
  MessageSquarePlus,
  MoonStar,
  ShieldCheck,
  Store,
  Timer,
  Users,
  X,
} from 'lucide-react';
import { OFFICIAL_CONTACT_EMAIL } from '../storage';
import { AppLanguage } from '../types';

export const PROJECT_CREATOR_AR = 'أحمد خالد محمود';
export const PROJECT_CREATOR_EN = 'Ahmed Khaled Mahmoud';
export const SOCIAL_X_URL = 'https://x.com/Unknown_78lm';
export const SOCIAL_YOUTUBE_URL =
  'https://youtube.com/@unknown7678-b4l?si=wr-yJv5CaIbvAti_';

function XLogoIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

function YouTubeLogoIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

interface SiteFeature {
  id: string;
  icon: typeof Info;
  titleAr: string;
  titleEn: string;
  descAr: string;
  descEn: string;
}

const SITE_FEATURES: SiteFeature[] = [
  {
    id: 'deeni',
    icon: MoonStar,
    titleAr: 'ديني والصلوات والسبحة',
    titleEn: 'Deeni, Prayers & Tasbih',
    descAr: 'تابع صلواتك الخمس، عدّاد التسبيح، وتحديات العادات اليومية مع مكافآت نقاط U.',
    descEn: 'Track daily prayers, tasbih counts, and habit challenges with U point rewards.',
  },
  {
    id: 'tasks',
    icon: CheckSquare,
    titleAr: 'المهام اليومية',
    titleEn: 'Daily Tasks & Goals',
    descAr: 'نظّم مهامك الدراسية أو الشخصية واحصل على مكافأة فورية عند إتمام كل مهمة.',
    descEn: 'Organize study or personal tasks and earn instant rewards upon completion.',
  },
  {
    id: 'pomodoro',
    icon: Timer,
    titleAr: 'برومودورو للعمل والمذاكرة',
    titleEn: 'Focus Timer (Pomodoro)',
    descAr: 'مؤقت تركيز للشغل أو المذاكرة أو المشاريع مع تسجيل جلساتك ومكافآت الإنجاز.',
    descEn: 'Dedicated focus sessions for work, study, or projects with completion rewards.',
  },
  {
    id: 'quizzes',
    icon: HelpCircle,
    titleAr: 'الكويزات التفاعلية',
    titleEn: 'Interactive Quizzes',
    descAr: 'أنشئ كويزات (اختيارات، مقالي، أكمل) وشاركها مع الآخرين ليحلوها ويكسبوا نقاط U.',
    descEn: 'Create & share MCQ, essay, and fill-in-the-blank quizzes so members earn U.',
  },
  {
    id: 'articles',
    icon: BookOpen,
    titleAr: 'المقالات المعرفية',
    titleEn: 'Knowledge Articles',
    descAr: 'اكتب ملخصاتك وما تعلمته بصورة مصغرة وخطوط متعددة، عامة أو خاصة، واكسب نقاطاً بعدد الكلمات.',
    descEn: 'Publish public or private notes with covers, custom title fonts, and word-count rewards.',
  },
  {
    id: 'freelance',
    icon: Briefcase,
    titleAr: 'فري لانس للشباب',
    titleEn: 'Youth-Friendly Freelance',
    descAr: 'اعرض مهاراتك أو اطلب خدمة بحد أقصى 100 uollar، مع معاينة بعلامة مائية، تواصل Telegram و WhatsApp، وخيار دفع بـ uollar أو فلوس حقيقية.',
    descEn: 'Offer skills or post projects up to 100 uollar with watermarked previews, Telegram/WhatsApp links, and uollar or real-money checkout.',
  },
  {
    id: 'store',
    icon: Store,
    titleAr: 'المتجر والمنتجات الرقمية',
    titleEn: 'Store & Digital Goods',
    descAr: 'خصّص هويتك، افتح صندوق الغموض وbox أمثال مصرية، وبِع أو اشترِ منتجات رقمية بروابط تحميل محمية لا تُفتح إلا بعد الشراء.',
    descEn: 'Customize your profile, open Mystery Drops & Proverbs Box, and trade digital goods with protected post-purchase download links.',
  },
  {
    id: 'social',
    icon: Users,
    titleAr: 'الأصدقاء والجروبات والتحويلات',
    titleEn: 'Friends, Groups & Transfers',
    descAr: 'حوّل عملة U مباشرة أو بشرط مشاهدة فيديو، وأنشئ جروبات مذاكرة ومهام وتحديات مع أصدقائك.',
    descEn: 'Send direct or video-conditional U transfers, challenge friends, and collaborate in task groups.',
  },
  {
    id: 'games',
    icon: Gamepad2,
    titleAr: 'ألعاب ترفيهية',
    titleEn: 'Mini-Games',
    descAr: 'مجموعة ألعاب سريعة لكسر الملل وزيادة رصيدك من نقاط U أثناء وقت الاستراحة.',
    descEn: 'Fun quick mini-games to unwind during breaks while earning extra U points.',
  },
  {
    id: 'donations',
    icon: HeartHandshake,
    titleAr: 'قسم التبرعات والخير',
    titleEn: 'Charity & Donations',
    descAr: 'روابط ومبادرات خيرية موثقة مثل بنك الطعام المصري لتسهيل الوصول إلى أعمال الخير.',
    descEn: 'Verified charity links and initiatives such as the Egyptian Food Bank.',
  },
];

export function AboutSiteContent({
  lang,
  onOpenFeedback,
}: {
  lang: AppLanguage;
  onOpenFeedback?: () => void;
}) {
  const isEn = lang === 'en';

  return (
    <div className="space-y-5">
      {/* Intro & Currency Explanation */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <div className="p-4 rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#242424] space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-zinc-900 dark:text-white">
            <Coins className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{isEn ? 'How the Dual Currency Works' : 'كيف يعمل نظام العملة؟'}</span>
          </div>
          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {isEn
              ? 'New Google members start with 250 U. Earn U points daily from prayers, tasks, focus sessions, quizzes, articles, and games, then convert them to uollar for the Store, Digital Products, and Freelance.'
              : 'يحصل كل عضو جديد عبر جوجل على 250 U تلقائياً. اجمع نقاط U يومياً من الصلوات والمهام والتركيز والكويزات والمقالات والألعاب، وحوّلها إلى uollar لاستخدامها في المتجر والمنتجات الرقمية وفري لانس.'}
          </p>
        </div>

        <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900/60 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-800 dark:text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{isEn ? 'Privacy, Safety & Sync' : 'الأمان والمزامنة والحماية'}</span>
          </div>
          <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
            {isEn
              ? 'Google-only sign-in syncs your wallet securely across devices, with optional password/passkey lock, watermarked freelance previews before payment, and protected download links for digital products. U & uollar are virtual points.'
              : 'الدخول عبر جوجل فقط يحفظ محفظتك بأمان عبر أجهزتك، مع قفل اختياري بكلمة مرور أو Passkey، ومعاينة بعلامة مائية في فري لانس قبل الدفع، وحماية روابط تحميل المنتجات الرقمية. عملتا U و uollar افتراضيتان.'}
          </p>
        </div>
      </div>

      {/* Features Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm sm:text-base font-bold text-zinc-950 dark:text-white inline-flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
            <span>{isEn ? 'Everything Inside uwallet' : 'كل ما يقدمه الموقع لك'}</span>
          </h3>
          <span className="text-[11px] font-semibold text-zinc-500 dark:text-zinc-400">
            {SITE_FEATURES.length} {isEn ? 'features' : 'مزايا رئيسية'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SITE_FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.id}
                className="p-3.5 rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#222222] space-y-1.5"
              >
                <div className="flex items-center gap-2">
                  <span className="w-7 h-7 rounded-lg bg-zinc-100 dark:bg-[#1a1a1a] border border-zinc-200 dark:border-[#2c2c2c] flex items-center justify-center shrink-0">
                    <Icon className="w-3.5 h-3.5 text-zinc-900 dark:text-white" />
                  </span>
                  <h4 className="text-xs sm:text-sm font-bold text-zinc-950 dark:text-white leading-tight">
                    {isEn ? feat.titleEn : feat.titleAr}
                  </h4>
                </div>
                <p className="text-[11px] sm:text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {isEn ? feat.descEn : feat.descAr}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Creator & Official Links */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
        <div className="md:col-span-4 p-4 rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#222222] flex flex-col justify-center gap-1">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {isEn ? 'Project Idea & Creator' : 'صاحب الفكرة'}
          </span>
          <p className="text-base font-extrabold text-zinc-950 dark:text-white">
            {isEn ? PROJECT_CREATOR_EN : PROJECT_CREATOR_AR}
          </p>
        </div>

        <div className="md:col-span-8 p-4 rounded-xl bg-white dark:bg-[#121212] border border-zinc-200 dark:border-[#222222] flex flex-col justify-between gap-3">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {isEn ? 'Official Email & Social Links' : 'البريد الإلكتروني وروابط التواصل'}
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            {onOpenFeedback && (
              <button
                type="button"
                onClick={onOpenFeedback}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold hover:opacity-90 transition-opacity inline-flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span>{isEn ? 'Send Feedback' : 'إرسال ملاحظات'}</span>
              </button>
            )}

            <a
              href={`mailto:${OFFICIAL_CONTACT_EMAIL}`}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-emerald-600 text-white dark:bg-emerald-500 dark:text-zinc-950 hover:bg-emerald-700 dark:hover:bg-emerald-400 text-xs font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <Mail className="w-4 h-4 shrink-0" />
              <span dir="ltr" className="font-mono-num">
                {OFFICIAL_CONTACT_EMAIL}
              </span>
            </a>

            <a
              href={SOCIAL_X_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black hover:bg-zinc-800 dark:hover:bg-zinc-200 text-xs font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <XLogoIcon className="w-3.5 h-3.5 shrink-0" />
              <span dir="ltr" className="font-mono-num">
                @Unknown_78lm
              </span>
            </a>

            <a
              href={SOCIAL_YOUTUBE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-zinc-100 dark:bg-[#1a1a1a] border border-zinc-300 dark:border-[#2e2e2e] hover:border-red-500 text-zinc-950 dark:text-white text-xs font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
            >
              <YouTubeLogoIcon className="w-3.5 h-3.5 text-red-600 dark:text-red-500 shrink-0" />
              <span>{isEn ? 'YouTube' : 'يوتيوب'}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

export function AboutSiteModal({
  isOpen,
  lang,
  onClose,
  onOpenFeedback,
}: {
  isOpen: boolean;
  lang: AppLanguage;
  onClose: () => void;
  onOpenFeedback?: () => void;
}) {
  if (!isOpen) return null;
  const isEn = lang === 'en';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'About the Site' : 'حول الموقع'}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[88vh] flex flex-col bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#282828] rounded-2xl overflow-hidden shadow-2xl"
      >
        <div className="p-4 sm:p-5 border-b border-zinc-200 dark:border-[#222222] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-zinc-200/80 dark:bg-[#171717] border border-zinc-300 dark:border-[#2a2a2a] flex items-center justify-center shrink-0">
              <Info className="w-5 h-5 text-zinc-950 dark:text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold text-zinc-950 dark:text-white truncate">
                {isEn ? 'About uwallet ·‿·' : 'حول موقع uwallet ·‿·'}
              </h2>
              <p className="text-[11px] sm:text-xs text-zinc-500 dark:text-zinc-400 truncate">
                {isEn
                  ? 'Platform guide, features, currency system & contact info'
                  : 'دليل المنصة، جميع المزايا، نظام العملة ومعلومات التواصل'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'إغلاق'}
            className="min-h-[38px] min-w-[38px] rounded-xl bg-zinc-200/70 dark:bg-[#1a1a1a] hover:bg-zinc-300 dark:hover:bg-[#262626] flex items-center justify-center text-zinc-700 dark:text-zinc-200 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 sm:p-6 overflow-y-auto">
          <AboutSiteContent
            lang={lang}
            onOpenFeedback={
              onOpenFeedback
                ? () => {
                    onClose();
                    onOpenFeedback();
                  }
                : undefined
            }
          />
        </div>
      </div>
    </div>
  );
}

export function AboutProjectSection({
  lang,
  onOpenFeedback,
}: {
  lang: AppLanguage;
  onOpenFeedback?: () => void;
}) {
  const isEn = lang === 'en';

  return (
    <section className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5 transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-zinc-200/80 dark:bg-[#161616] border border-zinc-300 dark:border-[#2a2a2a] flex items-center justify-center shrink-0">
            <Info className="w-5 h-5 text-zinc-950 dark:text-white" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-zinc-950 dark:text-white">
              {isEn ? 'About the Site' : 'حول الموقع والمشروع'}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-2xl">
              {isEn
                ? 'uwallet ·‿· is a virtual U currency rewards wallet and productivity hub featuring habits, prayers, Pomodoro, quizzes, knowledge articles, youth-friendly freelance, and a digital products store.'
                : 'منصة uwallet ·‿· هي محفظة رقمية افتراضية بنظام عملة U تجمع بين العادات اليومية، الصلوات، برومودورو، الكويزات، المقالات المعرفية، سوق فري لانس للشباب، ومتجر المنتجات الرقمية.'}
            </p>
          </div>
        </div>
      </div>

      <AboutSiteContent lang={lang} onOpenFeedback={onOpenFeedback} />
    </section>
  );
}

export function AboutProjectFooter({
  lang,
  className = '',
  onOpenFeedback,
}: {
  lang: AppLanguage;
  className?: string;
  onOpenFeedback?: () => void;
}) {
  const isEn = lang === 'en';
  const [aboutOpen, setAboutOpen] = useState(false);

  return (
    <>
      <footer
        className={`text-xs text-zinc-500 dark:text-zinc-400 border-t border-zinc-200 dark:border-[#181818] ${className}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <button
              type="button"
              onClick={() => setAboutOpen(true)}
              className="inline-flex items-center gap-1.5 font-bold text-zinc-900 dark:text-white hover:underline cursor-pointer py-1"
            >
              <Info className="w-3.5 h-3.5 shrink-0" />
              <span>{isEn ? 'About the Site' : 'حول الموقع'}</span>
            </button>
            <span aria-hidden="true">·</span>
            <span>
              {isEn
                ? `Idea by: ${PROJECT_CREATOR_EN}`
                : `صاحب الفكرة: ${PROJECT_CREATOR_AR}`}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {onOpenFeedback && (
              <button
                type="button"
                onClick={onOpenFeedback}
                className="inline-flex items-center gap-1.5 text-zinc-900 dark:text-white hover:underline font-bold transition-colors whitespace-nowrap py-1 cursor-pointer"
              >
                <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
                <span>{isEn ? 'Send Feedback' : 'إرسال ملاحظات'}</span>
              </button>
            )}

            <a
              href={`mailto:${OFFICIAL_CONTACT_EMAIL}`}
              className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300 hover:text-emerald-600 dark:hover:text-emerald-400 font-semibold transition-colors whitespace-nowrap py-1"
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span dir="ltr" className="font-mono-num">
                {OFFICIAL_CONTACT_EMAIL}
              </span>
            </a>

            <a
              href={SOCIAL_X_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-white font-semibold transition-colors whitespace-nowrap py-1"
            >
              <XLogoIcon className="w-3.5 h-3.5 shrink-0" />
              <span dir="ltr">@Unknown_78lm</span>
            </a>

            <a
              href={SOCIAL_YOUTUBE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-zinc-700 dark:text-zinc-300 hover:text-red-600 dark:hover:text-red-400 font-semibold transition-colors whitespace-nowrap py-1"
            >
              <YouTubeLogoIcon className="w-3.5 h-3.5 text-red-600 dark:text-red-500 shrink-0" />
              <span>{isEn ? 'YouTube' : 'يوتيوب'}</span>
            </a>
          </div>
        </div>
      </footer>

      <AboutSiteModal
        isOpen={aboutOpen}
        lang={lang}
        onClose={() => setAboutOpen(false)}
        onOpenFeedback={onOpenFeedback}
      />
    </>
  );
}
