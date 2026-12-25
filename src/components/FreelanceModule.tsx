import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BadgeCheck,
  Banknote,
  Briefcase,
  CheckCircle2,
  Clock,
  Code2,
  Coins,
  ExternalLink,
  Film,
  GraduationCap,
  ImagePlus,
  Inbox,
  Megaphone,
  MessageCircle,
  Mic,
  Palette,
  PenLine,
  Plus,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import { formatTimestampLocalized } from '../i18n';
import { formatU, roundU } from '../storage';
import {
  AppLanguage,
  FreelanceBidRecord,
  FreelanceCategory,
  FreelanceOrderRecord,
  FreelanceRequestRecord,
  FreelanceRoleMode,
  FreelanceServiceRecord,
} from '../types';
import { UserAvatar } from './UserAvatar';

export const FREELANCE_MAX_UOLLAR = 100;
export const FREELANCE_MIN_UOLLAR = 1;
const MAX_PREVIEW_IMAGE_CHARS = 47500;

export const FREELANCE_CATEGORIES: {
  id: FreelanceCategory;
  ar: string;
  en: string;
  icon: typeof Film;
}[] = [
  { id: 'video_editing', ar: 'مونتاج وفيديو', en: 'Video Editing', icon: Film },
  { id: 'programming', ar: 'برمجة وتطوير', en: 'Programming', icon: Code2 },
  { id: 'design', ar: 'تصميم وجرافيك', en: 'Design', icon: Palette },
  { id: 'writing', ar: 'كتابة وترجمة', en: 'Writing', icon: PenLine },
  { id: 'audio', ar: 'صوتيات وتعليق', en: 'Audio & VO', icon: Mic },
  { id: 'marketing', ar: 'تسويق ومحتوى', en: 'Marketing', icon: Megaphone },
  { id: 'tutoring', ar: 'شرح ومساعدة', en: 'Tutoring', icon: GraduationCap },
  { id: 'other', ar: 'مهارات أخرى', en: 'Other', icon: Sparkles },
];

export function getFreelanceCategoryMeta(cat: FreelanceCategory) {
  return FREELANCE_CATEGORIES.find((c) => c.id === cat) ?? FREELANCE_CATEGORIES[7];
}

export function isValidSafeHttpsUrl(raw?: string): boolean {
  if (!raw || !raw.trim()) return true;
  return /^https:\/\/.{3,392}$/.test(raw.trim());
}

export function normalizeTelegramInput(raw?: string): string | null {
  if (!raw || !raw.trim()) return null;
  let candidate = raw.trim();
  if (candidate.startsWith('@')) {
    candidate = `https://t.me/${candidate.slice(1)}`;
  } else if (/^(t\.me|telegram\.me)\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  } else if (/^[A-Za-z0-9_]{3,64}$/.test(candidate)) {
    candidate = `https://t.me/${candidate}`;
  }
  if (candidate.length > 200) return null;
  return /^https:\/\/(t\.me|telegram\.me)\/[A-Za-z0-9_+\-/?=&.]{2,160}$/.test(candidate)
    ? candidate
    : null;
}

export function normalizeWhatsappInput(raw?: string): string | null {
  if (!raw || !raw.trim()) return null;
  let candidate = raw.trim();
  if (/^(wa\.me|api\.whatsapp\.com)\//i.test(candidate)) {
    candidate = `https://${candidate}`;
  } else if (/^[\d\s+\-()]{6,22}$/.test(candidate)) {
    const digits = candidate.replace(/\D/g, '');
    if (digits.length >= 6 && digits.length <= 16) {
      candidate = `https://wa.me/${digits}`;
    }
  }
  if (candidate.length > 200) return null;
  return /^https:\/\/(wa\.me|api\.whatsapp\.com)\/[A-Za-z0-9_+\-/?=&.]{4,160}$/.test(candidate)
    ? candidate
    : null;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('read_error'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('img_load_error'));
    img.src = src;
  });
}

/**
 * Compresses an uploaded image and permanently burns a diagonal repeating
 * anti-scam watermark ("uwallet • PREVIEW • @seller") onto the JPEG pixels.
 */
async function createWatermarkedPreviewDataUrl(
  file: File,
  sellerHandle: string
): Promise<string> {
  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(dataUrl);

  const widths = [720, 600, 480, 380, 300];
  const qualities = [0.68, 0.56, 0.44, 0.34, 0.25];
  const wmText = `uwallet PREVIEW • @${sellerHandle}`;

  for (const targetW of widths) {
    const scale = Math.min(1, targetW / Math.max(1, img.width));
    const w = Math.max(120, Math.round(img.width * scale));
    const h = Math.max(90, Math.round(img.height * scale));
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('canvas_unavailable');

    ctx.drawImage(img, 0, 0, w, h);

    // Subtle dark veil to make watermark crisp on any background
    ctx.fillStyle = 'rgba(0, 0, 0, 0.14)';
    ctx.fillRect(0, 0, w, h);

    // Diagonal repeating anti-theft watermark
    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(-Math.PI / 6);
    const fontSize = Math.max(13, Math.round(w / 20));
    ctx.font = `800 ${fontSize}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const stepX = Math.max(150, fontSize * 11);
    const stepY = Math.max(64, fontSize * 3.8);
    for (let y = -h * 1.4; y <= h * 1.4; y += stepY) {
      for (let x = -w * 1.4; x <= w * 1.4; x += stepX) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
        ctx.fillText(wmText, x + 1, y + 1);
        ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
        ctx.fillText(wmText, x, y);
      }
    }
    ctx.restore();

    // Bottom corner protection ribbon
    const barH = Math.max(22, Math.round(h * 0.085));
    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.fillRect(0, h - barH, w, barH);
    ctx.fillStyle = '#ffffff';
    ctx.font = `700 ${Math.max(10, Math.round(barH * 0.48))}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('WATERMARKED PREVIEW • معاينة محمية قبل الدفع', w / 2, h - barH / 2);

    for (const q of qualities) {
      const out = canvas.toDataURL('image/jpeg', q);
      if (out.length <= MAX_PREVIEW_IMAGE_CHARS) {
        return out;
      }
    }
  }
  throw new Error('image_too_large');
}

function ContactBadges({
  telegramUrl,
  whatsappUrl,
  walletUrl,
  isEn,
}: {
  telegramUrl?: string;
  whatsappUrl?: string;
  walletUrl?: string;
  isEn: boolean;
}) {
  if (!telegramUrl && !whatsappUrl && !walletUrl) return null;
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {telegramUrl && (
        <a
          href={telegramUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-500/12 border border-sky-500/30 text-sky-700 dark:text-sky-300 text-[11px] font-bold hover:bg-sky-500/20 transition-colors"
        >
          <Send className="w-3 h-3" />
          <span>{isEn ? 'Telegram' : 'تيليجرام'}</span>
        </a>
      )}
      {whatsappUrl && (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-500/12 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold hover:bg-emerald-500/20 transition-colors"
        >
          <MessageCircle className="w-3 h-3" />
          <span>{isEn ? 'WhatsApp' : 'واتساب'}</span>
        </a>
      )}
      {walletUrl && (
        <a
          href={walletUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-500/12 border border-amber-500/30 text-amber-700 dark:text-amber-300 text-[11px] font-bold hover:bg-amber-500/20 transition-colors"
        >
          <Wallet className="w-3 h-3" />
          <span>{isEn ? 'Wallet Link' : 'رابط المحفظة'}</span>
        </a>
      )}
    </div>
  );
}

export interface CreateFreelanceServiceInput {
  title: string;
  category: FreelanceCategory;
  description: string;
  priceUollar: number;
  deliveryDays: number;
  portfolioUrl?: string;
  telegramUrl?: string;
  whatsappUrl?: string;
  walletUrl: string;
}

export interface CreateFreelanceRequestInput {
  title: string;
  category: FreelanceCategory;
  description: string;
  budgetUollar: number;
  deliveryDays: number;
  telegramUrl?: string;
  whatsappUrl?: string;
}

export interface SubmitFreelanceBidInput {
  request: FreelanceRequestRecord;
  priceUollar: number;
  deliveryDays: number;
  message: string;
  telegramUrl?: string;
  whatsappUrl?: string;
  walletUrl: string;
}

export interface DeliverFreelanceOrderInput {
  order: FreelanceOrderRecord;
  note: string;
  previewImage?: string;
  previewLink?: string;
  watermarkConfirmed: boolean;
  walletUrl: string;
}

interface FreelanceModuleProps {
  currentMemberUid: string;
  currentUsername: string;
  uollarBalance: number;
  isAdmin: boolean;
  canModerate: boolean;
  lang: AppLanguage;
  services: FreelanceServiceRecord[];
  requests: FreelanceRequestRecord[];
  orders: FreelanceOrderRecord[];
  localBids: FreelanceBidRecord[];
  onOpenConvertModal: () => void;
  onCreateService: (
    input: CreateFreelanceServiceInput
  ) => Promise<string | null> | string | null;
  onToggleServiceActive: (
    service: FreelanceServiceRecord,
    active: boolean
  ) => Promise<string | null> | string | null;
  onDeleteService: (
    service: FreelanceServiceRecord
  ) => Promise<string | null> | string | null;
  onOrderService: (
    service: FreelanceServiceRecord,
    brief: string,
    clientTelegramUrl?: string,
    clientWhatsappUrl?: string
  ) => Promise<string | null> | string | null;
  onCreateRequest: (
    input: CreateFreelanceRequestInput
  ) => Promise<string | null> | string | null;
  onDeleteRequest: (
    reqItem: FreelanceRequestRecord
  ) => Promise<string | null> | string | null;
  onSubscribeBids: (
    requestId: string,
    onUpdate: (bids: FreelanceBidRecord[]) => void
  ) => () => void;
  onSubmitBid: (
    input: SubmitFreelanceBidInput
  ) => Promise<string | null> | string | null;
  onAcceptBid: (
    reqItem: FreelanceRequestRecord,
    bid: FreelanceBidRecord
  ) => Promise<string | null> | string | null;
  onFreelancerAcceptOrder: (
    order: FreelanceOrderRecord
  ) => Promise<string | null> | string | null;
  onCancelOrder: (
    order: FreelanceOrderRecord
  ) => Promise<string | null> | string | null;
  onDeliverOrder: (
    input: DeliverFreelanceOrderInput
  ) => Promise<string | null> | string | null;
  onApproveOrderUollar: (
    order: FreelanceOrderRecord
  ) => Promise<string | null> | string | null;
  onSubmitRealMoneyPayment: (
    order: FreelanceOrderRecord,
    proofNote: string
  ) => Promise<string | null> | string | null;
  onConfirmRealMoneyReceived: (
    order: FreelanceOrderRecord,
    finalLink?: string
  ) => Promise<string | null> | string | null;
  onRejectRealMoneyReceived: (
    order: FreelanceOrderRecord
  ) => Promise<string | null> | string | null;
  onSendFinalDeliveryLink: (
    order: FreelanceOrderRecord,
    finalLink: string
  ) => Promise<string | null> | string | null;
}

export function FreelanceModule({
  currentMemberUid,
  currentUsername,
  uollarBalance,
  isAdmin,
  canModerate,
  lang,
  services,
  requests,
  orders,
  localBids,
  onOpenConvertModal,
  onCreateService,
  onToggleServiceActive,
  onDeleteService,
  onOrderService,
  onCreateRequest,
  onDeleteRequest,
  onSubscribeBids,
  onSubmitBid,
  onAcceptBid,
  onFreelancerAcceptOrder,
  onCancelOrder,
  onDeliverOrder,
  onApproveOrderUollar,
  onSubmitRealMoneyPayment,
  onConfirmRealMoneyReceived,
  onRejectRealMoneyReceived,
  onSendFinalDeliveryLink,
}: FreelanceModuleProps) {
  const isEn = lang === 'en';

  // Mandatory role prompt every time the user enters the Freelance tab
  const [roleMode, setRoleMode] = useState<FreelanceRoleMode | null>(null);
  const [clientTab, setClientTab] = useState<'browse' | 'post_request' | 'my_orders'>(
    'browse'
  );
  const [workerTab, setWorkerTab] = useState<
    'open_requests' | 'my_services' | 'add_service' | 'work_orders'
  >('open_requests');

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<FreelanceCategory | 'all'>('all');

  // Service publish form (Freelancer)
  const [srvTitle, setSrvTitle] = useState('');
  const [srvCat, setSrvCat] = useState<FreelanceCategory>('video_editing');
  const [srvDesc, setSrvDesc] = useState('');
  const [srvPrice, setSrvPrice] = useState('10');
  const [srvDays, setSrvDays] = useState('3');
  const [srvUrl, setSrvUrl] = useState('');
  const [srvTelegram, setSrvTelegram] = useState('');
  const [srvWhatsapp, setSrvWhatsapp] = useState('');
  const [srvWallet, setSrvWallet] = useState('');

  // Open Request publish form (Client)
  const [reqTitle, setReqTitle] = useState('');
  const [reqCat, setReqCat] = useState<FreelanceCategory>('programming');
  const [reqDesc, setReqDesc] = useState('');
  const [reqBudget, setReqBudget] = useState('25');
  const [reqDays, setReqDays] = useState('5');
  const [reqTelegram, setReqTelegram] = useState('');
  const [reqWhatsapp, setReqWhatsapp] = useState('');

  // Service ordering sheet
  const [orderingService, setOrderingService] = useState<FreelanceServiceRecord | null>(
    null
  );
  const [orderBrief, setOrderBrief] = useState('');
  const [orderTelegram, setOrderTelegram] = useState('');
  const [orderWhatsapp, setOrderWhatsapp] = useState('');

  // Bidding sheet (Freelancer)
  const [biddingRequest, setBiddingRequest] = useState<FreelanceRequestRecord | null>(
    null
  );
  const [bidPrice, setBidPrice] = useState('15');
  const [bidDays, setBidDays] = useState('3');
  const [bidMessage, setBidMessage] = useState('');
  const [bidTelegram, setBidTelegram] = useState('');
  const [bidWhatsapp, setBidWhatsapp] = useState('');
  const [bidWallet, setBidWallet] = useState('');

  // Viewing bids for a client's open request
  const [viewingBidsRequestId, setViewingBidsRequestId] = useState<string | null>(null);
  const [subscribedBids, setSubscribedBids] = useState<FreelanceBidRecord[]>([]);

  // Delivery sheet (Freelancer — Watermarked Preview First)
  const [deliveringOrder, setDeliveringOrder] = useState<FreelanceOrderRecord | null>(
    null
  );
  const [deliveryNote, setDeliveryNote] = useState('');
  const [previewImage, setPreviewImage] = useState('');
  const [previewLink, setPreviewLink] = useState('');
  const [deliveryWalletUrl, setDeliveryWalletUrl] = useState('');
  const [watermarkConfirmed, setWatermarkConfirmed] = useState(false);
  const [isWatermarking, setIsWatermarking] = useState(false);
  const previewFileInputRef = useRef<HTMLInputElement | null>(null);

  // Client Approval & Payment Choice modal (uollar vs real money)
  const [approvingOrder, setApprovingOrder] = useState<FreelanceOrderRecord | null>(null);
  const [selectedPayMethod, setSelectedPayMethod] = useState<'uollar' | 'real_money' | null>(
    null
  );
  const [paymentProofNote, setPaymentProofNote] = useState('');

  // Inline final unwatermarked link inputs (keyed by orderId)
  const [finalLinksByOrder, setFinalLinksByOrder] = useState<Record<string, string>>({});

  // Feedback & busy
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!viewingBidsRequestId) {
      setSubscribedBids([]);
      return;
    }
    const unsub = onSubscribeBids(viewingBidsRequestId, setSubscribedBids);
    return () => {
      unsub();
    };
  }, [viewingBidsRequestId, onSubscribeBids]);

  const activeBidsForViewedRequest = useMemo(() => {
    if (!viewingBidsRequestId) return [];
    const map = new Map<string, FreelanceBidRecord>();
    for (const b of localBids) {
      if (b.requestId === viewingBidsRequestId) map.set(b.id, b);
    }
    for (const b of subscribedBids) {
      if (b.requestId === viewingBidsRequestId) map.set(b.id, b);
    }
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [viewingBidsRequestId, localBids, subscribedBids]);

  const filteredServices = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return services.filter((s) => {
      if (!s.active) return false;
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false;
      if (q) {
        return (
          s.title.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q) ||
          s.sellerName.toLowerCase().includes(q) ||
          s.sellerUsername.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [services, categoryFilter, searchQuery]);

  const filteredOpenRequests = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return requests.filter((r) => {
      if (r.status !== 'open') return false;
      if (categoryFilter !== 'all' && r.category !== categoryFilter) return false;
      if (q) {
        return (
          r.title.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.clientName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [requests, categoryFilter, searchQuery]);

  const myServices = useMemo(
    () => services.filter((s) => s.sellerUid === currentMemberUid),
    [services, currentMemberUid]
  );

  const myRequests = useMemo(
    () => requests.filter((r) => r.clientUid === currentMemberUid),
    [requests, currentMemberUid]
  );

  const myClientOrders = useMemo(
    () => orders.filter((o) => o.clientUid === currentMemberUid),
    [orders, currentMemberUid]
  );

  const myWorkOrders = useMemo(
    () => orders.filter((o) => o.freelancerUid === currentMemberUid),
    [orders, currentMemberUid]
  );

  const myPendingWorkCount = useMemo(
    () => myWorkOrders.filter((o) => o.status === 'pending' || o.status === 'in_progress').length,
    [myWorkOrders]
  );

  const myDeliveredClientCount = useMemo(
    () => myClientOrders.filter((o) => o.status === 'delivered').length,
    [myClientOrders]
  );

  const myEarnedUollar = useMemo(
    () =>
      roundU(
        myWorkOrders
          .filter((o) => o.status === 'completed')
          .reduce((sum, o) => sum + o.priceUollar, 0)
      ),
    [myWorkOrders]
  );

  const statusBadge = (status: FreelanceOrderRecord['status']) => {
    switch (status) {
      case 'pending':
        return {
          label: isEn ? 'Waiting Acceptance' : 'بانتظار القبول',
          cls: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
        };
      case 'in_progress':
        return {
          label: isEn ? 'In Progress' : 'قيد التنفيذ',
          cls: 'bg-sky-500/15 text-sky-700 dark:text-sky-300',
        };
      case 'delivered':
        return {
          label: isEn ? 'Preview Ready — Review' : 'معاينة بعلامة مائية — للمراجعة',
          cls: 'bg-violet-500/15 text-violet-700 dark:text-violet-300',
        };
      case 'payment_pending_confirm':
        return {
          label: isEn ? 'Confirm Real Payment' : 'بانتظار تأكيد الدفع الحقيقي',
          cls: 'bg-amber-500/20 text-amber-800 dark:text-amber-200',
        };
      case 'completed':
        return {
          label: isEn ? 'Completed' : 'مكتمل',
          cls: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
        };
      case 'cancelled':
        return {
          label: isEn ? 'Cancelled' : 'ملغي',
          cls: 'bg-red-500/15 text-red-700 dark:text-red-300',
        };
    }
  };

  // Clear inline notices when switching tabs/roles
  const clearNotices = () => {
    setFormError(null);
    setFormSuccess(null);
  };

  // Handle selecting an image to auto-watermark in Deliver Work modal
  const handlePickPreviewImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError(
        isEn ? 'Please choose an image file (PNG/JPG/WEBP).' : 'اختر صورة صالحة (PNG / JPG / WEBP).'
      );
      return;
    }
    setIsWatermarking(true);
    clearNotices();
    try {
      const wmDataUrl = await createWatermarkedPreviewDataUrl(file, currentUsername);
      setPreviewImage(wmDataUrl);
      setWatermarkConfirmed(true);
    } catch {
      setFormError(
        isEn
          ? 'Could not watermark this image. Try a smaller image or use a preview link.'
          : 'تعذر تجهيز العلامة المائية لهذه الصورة. جرّب صورة أصغر أو ضع رابط معاينة.'
      );
    } finally {
      setIsWatermarking(false);
    }
  };

  // Publish Service handler
  const handlePublishService = async (e: React.FormEvent) => {
    e.preventDefault();
    clearNotices();
    const price = roundU(Number(srvPrice));
    const days = Math.round(Number(srvDays));

    if (srvTitle.trim().length < 3) {
      setFormError(isEn ? 'Enter a clear service title.' : 'اكتب عنواناً واضحاً للخدمة.');
      return;
    }
    if (srvDesc.trim().length < 10) {
      setFormError(
        isEn
          ? 'Describe your service in at least 10 characters.'
          : 'اشرح تفاصيل الخدمة في 10 أحرف على الأقل.'
      );
      return;
    }
    if (!Number.isFinite(price) || price < FREELANCE_MIN_UOLLAR || price > FREELANCE_MAX_UOLLAR) {
      setFormError(
        isEn
          ? `Service price must be between 1 and ${FREELANCE_MAX_UOLLAR} uollar.`
          : `سعر الخدمة يجب أن يكون بين 1 و ${FREELANCE_MAX_UOLLAR} uollar فقط.`
      );
      return;
    }
    if (!Number.isFinite(days) || days < 1 || days > 30) {
      setFormError(isEn ? 'Delivery days must be 1–30.' : 'مدة التسليم بين 1 و 30 يوماً.');
      return;
    }
    if (srvUrl.trim() && !isValidSafeHttpsUrl(srvUrl)) {
      setFormError(
        isEn ? 'Portfolio link must start with https://' : 'رابط الأعمال يجب أن يبدأ بـ https://'
      );
      return;
    }
    const tg = normalizeTelegramInput(srvTelegram);
    const wa = normalizeWhatsappInput(srvWhatsapp);
    if (srvTelegram.trim() && !tg) {
      setFormError(
        isEn
          ? 'Enter a valid Telegram username (@name) or https://t.me/ link.'
          : 'أدخل رابط أو يوزر تيليجرام صحيح (مثال: @username أو https://t.me/...).'
      );
      return;
    }
    if (srvWhatsapp.trim() && !wa) {
      setFormError(
        isEn
          ? 'Enter a valid WhatsApp phone (with country code) or https://wa.me/ link.'
          : 'أدخل رقم واتساب صحيح بكود الدولة أو رابط https://wa.me/...'
      );
      return;
    }
    if (!tg && !wa) {
      setFormError(
        isEn
          ? 'Add at least one contact link (Telegram or WhatsApp).'
          : 'أضف رابط تواصل واحد على الأقل (تيليجرام أو واتساب).'
      );
      return;
    }
    if (!srvWallet.trim() || !isValidSafeHttpsUrl(srvWallet)) {
      setFormError(
        isEn
          ? 'Your wallet link (https://...) is required in case a client pays real money.'
          : 'رابط محفظتك (https://...) إجباري لاستلام الفلوس الحقيقية أو للظروف الطارئة.'
      );
      return;
    }

    setBusyId('create_service');
    try {
      const err = await onCreateService({
        title: srvTitle.trim().slice(0, 100),
        category: srvCat,
        description: srvDesc.trim().slice(0, 1000),
        priceUollar: price,
        deliveryDays: days,
        portfolioUrl: srvUrl.trim() || undefined,
        telegramUrl: tg || undefined,
        whatsappUrl: wa || undefined,
        walletUrl: srvWallet.trim(),
      });
      if (err) {
        setFormError(err);
      } else {
        setFormSuccess(
          isEn ? 'Your service is live!' : 'تم نشر خدمتك بنجاح في سوق فري لانس!'
        );
        setSrvTitle('');
        setSrvDesc('');
        setSrvPrice('10');
        setSrvDays('3');
        setSrvUrl('');
        setSrvTelegram('');
        setSrvWhatsapp('');
        setSrvWallet('');
        setWorkerTab('my_services');
      }
    } finally {
      setBusyId(null);
    }
  };

  // Post Open Request handler
  const handlePostRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    clearNotices();
    const budget = roundU(Number(reqBudget));
    const days = Math.round(Number(reqDays));

    if (reqTitle.trim().length < 3) {
      setFormError(isEn ? 'Enter a project title.' : 'اكتب عنواناً للمشروع أو الطلب.');
      return;
    }
    if (reqDesc.trim().length < 10) {
      setFormError(
        isEn
          ? 'Describe what you need in at least 10 characters.'
          : 'اشرح ما تحتاجه في 10 أحرف على الأقل.'
      );
      return;
    }
    if (
      !Number.isFinite(budget) ||
      budget < FREELANCE_MIN_UOLLAR ||
      budget > FREELANCE_MAX_UOLLAR
    ) {
      setFormError(
        isEn
          ? `Budget must be between 1 and ${FREELANCE_MAX_UOLLAR} uollar.`
          : `الميزانية يجب أن تكون بين 1 و ${FREELANCE_MAX_UOLLAR} uollar فقط.`
      );
      return;
    }
    if (!Number.isFinite(days) || days < 1 || days > 30) {
      setFormError(isEn ? 'Delivery days must be 1–30.' : 'مدة التنفيذ بين 1 و 30 يوماً.');
      return;
    }
    const tg = normalizeTelegramInput(reqTelegram);
    const wa = normalizeWhatsappInput(reqWhatsapp);
    if (reqTelegram.trim() && !tg) {
      setFormError(
        isEn
          ? 'Enter a valid Telegram username or https://t.me/ link.'
          : 'أدخل رابط أو يوزر تيليجرام صحيح.'
      );
      return;
    }
    if (reqWhatsapp.trim() && !wa) {
      setFormError(
        isEn
          ? 'Enter a valid WhatsApp phone or https://wa.me/ link.'
          : 'أدخل رقم واتساب صحيح بكود الدولة أو رابط https://wa.me/...'
      );
      return;
    }
    if (!tg && !wa) {
      setFormError(
        isEn
          ? 'Add at least one contact link (Telegram or WhatsApp) so freelancers can reach you.'
          : 'أضف رابط تواصل واحد على الأقل (تيليجرام أو واتساب) للتواصل مع المنفذ.'
      );
      return;
    }

    setBusyId('create_request');
    try {
      const err = await onCreateRequest({
        title: reqTitle.trim().slice(0, 100),
        category: reqCat,
        description: reqDesc.trim().slice(0, 1000),
        budgetUollar: budget,
        deliveryDays: days,
        telegramUrl: tg || undefined,
        whatsappUrl: wa || undefined,
      });
      if (err) {
        setFormError(err);
      } else {
        setFormSuccess(
          isEn
            ? 'Your project request is now open for proposals!'
            : 'تم نشر مشروعك بنجاح وبانتظار عروض المستقلين!'
        );
        setReqTitle('');
        setReqDesc('');
        setReqBudget('25');
        setReqDays('5');
        setReqTelegram('');
        setReqWhatsapp('');
        setClientTab('my_orders');
      }
    } finally {
      setBusyId(null);
    }
  };

  // Submit Order for a Service
  const handleConfirmOrderService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderingService) return;
    clearNotices();
    if (orderBrief.trim().length < 5) {
      setFormError(
        isEn
          ? 'Please write at least 5 characters explaining what you need.'
          : 'اكتب تفاصيل طلبك (5 أحرف على الأقل).'
      );
      return;
    }
    const tg = normalizeTelegramInput(orderTelegram);
    const wa = normalizeWhatsappInput(orderWhatsapp);
    if (orderTelegram.trim() && !tg) {
      setFormError(
        isEn ? 'Enter a valid Telegram link or @username.' : 'رابط أو يوزر تيليجرام غير صحيح.'
      );
      return;
    }
    if (orderWhatsapp.trim() && !wa) {
      setFormError(
        isEn ? 'Enter a valid WhatsApp phone or link.' : 'رقم أو رابط واتساب غير صحيح.'
      );
      return;
    }
    if (!tg && !wa) {
      setFormError(
        isEn
          ? 'Please enter Telegram or WhatsApp so the freelancer can contact you.'
          : 'أضف تيليجرام أو واتساب ليتواصل معك صاحب الخدمة.'
      );
      return;
    }

    setBusyId(`order_${orderingService.id}`);
    try {
      const err = await onOrderService(
        orderingService,
        orderBrief.trim().slice(0, 1000),
        tg || undefined,
        wa || undefined
      );
      if (err) {
        setFormError(err);
      } else {
        setOrderingService(null);
        setOrderBrief('');
        setOrderTelegram('');
        setOrderWhatsapp('');
        setClientTab('my_orders');
        setFormSuccess(
          isEn
            ? 'Order placed! Amount reserved safely until you approve the watermarked preview.'
            : 'تم إرسال طلب الخدمة وحجز المبلغ بأمان لحين مراجعة المعاينة ذات العلامة المائية.'
        );
      }
    } finally {
      setBusyId(null);
    }
  };

  // Submit Proposal (Bid) on Open Request
  const handleConfirmBid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!biddingRequest) return;
    clearNotices();
    const price = roundU(Number(bidPrice));
    const days = Math.round(Number(bidDays));

    if (!Number.isFinite(price) || price < FREELANCE_MIN_UOLLAR || price > FREELANCE_MAX_UOLLAR) {
      setFormError(
        isEn
          ? `Price must be 1–${FREELANCE_MAX_UOLLAR} uollar.`
          : `السعر يجب أن يكون بين 1 و ${FREELANCE_MAX_UOLLAR} uollar.`
      );
      return;
    }
    if (!Number.isFinite(days) || days < 1 || days > 30) {
      setFormError(isEn ? 'Delivery days must be 1–30.' : 'المدة بين 1 و 30 يوماً.');
      return;
    }
    if (bidMessage.trim().length < 5) {
      setFormError(
        isEn ? 'Write a short pitch (at least 5 characters).' : 'اكتب رسالة عرض مختصرة.'
      );
      return;
    }
    const tg = normalizeTelegramInput(bidTelegram);
    const wa = normalizeWhatsappInput(bidWhatsapp);
    if (bidTelegram.trim() && !tg) {
      setFormError(
        isEn ? 'Enter a valid Telegram link or @username.' : 'رابط أو يوزر تيليجرام غير صحيح.'
      );
      return;
    }
    if (bidWhatsapp.trim() && !wa) {
      setFormError(
        isEn ? 'Enter a valid WhatsApp phone or link.' : 'رقم أو رابط واتساب غير صحيح.'
      );
      return;
    }
    if (!bidWallet.trim() || !isValidSafeHttpsUrl(bidWallet)) {
      setFormError(
        isEn
          ? 'Your wallet link (https://...) is required to submit a proposal.'
          : 'رابط محفظتك (https://...) إجباري لإرسال العرض.'
      );
      return;
    }

    setBusyId(`bid_${biddingRequest.id}`);
    try {
      const err = await onSubmitBid({
        request: biddingRequest,
        priceUollar: price,
        deliveryDays: days,
        message: bidMessage.trim().slice(0, 500),
        telegramUrl: tg || undefined,
        whatsappUrl: wa || undefined,
        walletUrl: bidWallet.trim(),
      });
      if (err) {
        setFormError(err);
      } else {
        setBiddingRequest(null);
        setBidMessage('');
        setBidTelegram('');
        setBidWhatsapp('');
        setBidWallet('');
        setFormSuccess(isEn ? 'Your proposal has been sent!' : 'تم إرسال عرضك بنجاح!');
      }
    } finally {
      setBusyId(null);
    }
  };

  // Deliver Watermarked Preview
  const handleConfirmDeliver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deliveringOrder) return;
    clearNotices();
    if (deliveryNote.trim().length < 3) {
      setFormError(
        isEn ? 'Add a delivery note.' : 'اكتب ملاحظة التسليم أو ملخص ما أنجزته.'
      );
      return;
    }
    if (!previewImage && !previewLink.trim()) {
      setFormError(
        isEn
          ? 'Upload a watermarked preview image OR provide a watermarked preview link before payment.'
          : 'لازم ترفع صورة معاينة بعلامة مائية أو رابط معاينة محمي قبل أن يدفع العميل.'
      );
      return;
    }
    if (previewLink.trim() && !isValidSafeHttpsUrl(previewLink)) {
      setFormError(
        isEn
          ? 'Preview link must start with https://'
          : 'رابط المعاينة يجب أن يبدأ بـ https://'
      );
      return;
    }
    if (!deliveryWalletUrl.trim() || !isValidSafeHttpsUrl(deliveryWalletUrl)) {
      setFormError(
        isEn
          ? 'A valid wallet link (https://...) is required so the client can pay real money if chosen.'
          : 'رابط محفظتك (https://...) إجباري ليتمكن العميل من تحويل فلوس حقيقية إن اختار ذلك.'
      );
      return;
    }
    if (!watermarkConfirmed) {
      setFormError(
        isEn
          ? 'Please confirm your preview is watermarked to protect against fraud.'
          : 'يرجى تأكيد أن المعاينة تحتوي على علامة مائية لحماية عملك من النصب أو النسخ.'
      );
      return;
    }

    setBusyId(`deliver_${deliveringOrder.id}`);
    try {
      const err = await onDeliverOrder({
        order: deliveringOrder,
        note: deliveryNote.trim().slice(0, 1000),
        previewImage: previewImage || undefined,
        previewLink: previewLink.trim() || undefined,
        watermarkConfirmed: true,
        walletUrl: deliveryWalletUrl.trim(),
      });
      if (err) {
        setFormError(err);
      } else {
        setDeliveringOrder(null);
        setDeliveryNote('');
        setPreviewImage('');
        setPreviewLink('');
        setDeliveryWalletUrl('');
        setWatermarkConfirmed(false);
        setFormSuccess(
          isEn
            ? 'Watermarked preview sent! Client can now choose uollar or real money.'
            : 'تم إرسال المعاينة بالعلامة المائية! العميل الآن يختار الدفع بـ uollar أو بفلوس حقيقية.'
        );
      }
    } finally {
      setBusyId(null);
    }
  };

  // =========================================================================
  // 1) Mandatory Entry Role Gate — "عايز خدمة ولا عايز تشتغل؟"
  // =========================================================================
  if (roleMode === null) {
    return (
      <div className="space-y-6">
        <div className="rounded-3xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] p-6 sm:p-10 text-center space-y-6">
          <div className="space-y-2 max-w-xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[11px] font-bold">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                {isEn
                  ? 'No age barrier • Max 100 uollar per service'
                  : 'بدون شرط سن • أقصى سعر للخدمة 100 uollar'}
              </span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-950 dark:text-white leading-tight">
              {isEn
                ? 'Welcome to Freelance — What brings you here?'
                : 'أهلاً بك في فري لانس — أنت داخل عشان إيه؟'}
            </h2>
            <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              {isEn
                ? 'A Khamsat & Mostaql-style space inside uwallet for talented youth (video editing, coding, design, writing & more) paid in uollar.'
                : 'مساحة عمل حر زي خمسات ومستقل للشباب وأصحاب المهارات (مونتاج، برمجة، تصميم، كتابة...) اللي لسه أقل من السن القانوني — كل خدمة مقابل سعر بحد أقصى 100 uollar.'}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-3xl mx-auto">
            {/* Client Card */}
            <button
              type="button"
              onClick={() => {
                setRoleMode('client');
                clearNotices();
              }}
              className="group text-start p-6 rounded-2xl bg-white dark:bg-[#141414] border-2 border-zinc-200 dark:border-[#2a2a2a] hover:border-emerald-500 dark:hover:border-emerald-500 transition-all cursor-pointer flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 inline-flex items-center justify-center">
                  <ShoppingBag className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-xl font-extrabold text-zinc-950 dark:text-white">
                    {isEn ? 'I Need a Service' : 'عايز خدمة'}
                  </h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {isEn
                      ? 'Browse ready services or post an open project and receive proposals up to 100 uollar.'
                      : 'تصفّح الخدمات الجاهزة أو انشر مشروعاً مفتوحاً لتصلك عروض من المبدعين (حتى 100 uollar).'}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400">
                <span>
                  {services.filter((s) => s.active).length}{' '}
                  {isEn ? 'active services' : 'خدمة متاحة'}
                </span>
                <span>{isEn ? 'Enter →' : 'دخول ←'}</span>
              </div>
            </button>

            {/* Freelancer Card */}
            <button
              type="button"
              onClick={() => {
                setRoleMode('freelancer');
                clearNotices();
              }}
              className="group text-start p-6 rounded-2xl bg-white dark:bg-[#141414] border-2 border-zinc-200 dark:border-[#2a2a2a] hover:border-zinc-950 dark:hover:border-white transition-all cursor-pointer flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-zinc-950 text-white dark:bg-white dark:text-black inline-flex items-center justify-center">
                  <Briefcase className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-xl font-extrabold text-zinc-950 dark:text-white">
                    {isEn ? 'I Want to Work' : 'عايز أشتغل'}
                  </h3>
                  <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {isEn
                      ? 'Offer your skills (video editing, coding, design...) or bid on open requests and earn uollar.'
                      : 'اعرض مهاراتك (مونتاج، برمجة، تصميم...) أو قدّم عروضاً على المشاريع المفتوحة واكسب uollar.'}
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs font-bold text-zinc-900 dark:text-white">
                <span>
                  {requests.filter((r) => r.status === 'open').length}{' '}
                  {isEn ? 'open projects' : 'مشروع مفتوح'}
                </span>
                <span>{isEn ? 'Start →' : 'ابدأ الشغل ←'}</span>
              </div>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 text-xs text-zinc-500 dark:text-zinc-400 pt-2">
            <span className="font-mono-num font-bold text-zinc-900 dark:text-white">
              {isEn ? 'Your uollar:' : 'رصيدك:'} {formatU(uollarBalance)} uollar
            </span>
            <span>·</span>
            <button
              type="button"
              onClick={onOpenConvertModal}
              className="text-emerald-600 dark:text-emerald-400 font-bold hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>{isEn ? 'Convert U to uollar' : 'تحويل U إلى uollar'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2) Active Workspace (Client or Freelancer)
  // =========================================================================
  return (
    <div className="space-y-5">
      {/* Mode Banner & uollar Wallet Bar */}
      <div className="rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl shrink-0 inline-flex items-center justify-center ${
              roleMode === 'client'
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : 'bg-zinc-950 text-white dark:bg-white dark:text-black'
            }`}
          >
            {roleMode === 'client' ? (
              <ShoppingBag className="w-5 h-5" />
            ) : (
              <Briefcase className="w-5 h-5" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-zinc-950 dark:text-white truncate">
              {roleMode === 'client'
                ? isEn
                  ? 'Mode: Looking for a Service'
                  : 'الوضع الحالي: عايز خدمة'
                : isEn
                ? 'Mode: Ready to Work'
                : 'الوضع الحالي: عايز أشتغل'}
            </p>
            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {isEn
                ? `Max service price: ${FREELANCE_MAX_UOLLAR} uollar • No age limit`
                : `أقصى سعر للخدمة: ${FREELANCE_MAX_UOLLAR} uollar • بدون عائق سن`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="px-3 py-2 rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#2a2a2a] text-xs font-mono-num font-bold text-zinc-950 dark:text-white">
            {formatU(uollarBalance)} uollar
            {roleMode === 'freelancer' && myEarnedUollar > 0 && (
              <span className="ms-2 text-emerald-600 dark:text-emerald-400">
                (+{formatU(myEarnedUollar)})
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onOpenConvertModal}
            className="min-h-[38px] px-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
            <span>{isEn ? 'Convert' : 'تحويل'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRoleMode(roleMode === 'client' ? 'freelancer' : 'client');
              clearNotices();
            }}
            className="min-h-[38px] px-3 rounded-xl border border-zinc-300 dark:border-[#2c2c2c] text-xs font-bold text-zinc-800 dark:text-zinc-200 hover:border-zinc-950 dark:hover:border-white cursor-pointer"
          >
            {roleMode === 'client'
              ? isEn
                ? 'Switch to Work'
                : 'التبديل إلى أشتغل'
              : isEn
              ? 'Switch to Service'
              : 'التبديل إلى عايز خدمة'}
          </button>
        </div>
      </div>

      {/* Inline Global Feedback */}
      {formSuccess && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-xs font-bold text-emerald-700 dark:text-emerald-300 flex items-center justify-between gap-2">
          <span>{formSuccess}</span>
          <button type="button" onClick={() => setFormSuccess(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
      {formError && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-4 py-3 text-xs font-bold text-red-700 dark:text-red-300 flex items-center justify-between gap-2">
          <span>{formError}</span>
          <button type="button" onClick={() => setFormError(null)} className="cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* ================================================================= */}
      {/* CLIENT MODE («عايز خدمة»)                                         */}
      {/* ================================================================= */}
      {roleMode === 'client' && (
        <>
          <div className="flex flex-wrap gap-2 bg-zinc-100 dark:bg-[#111111] border border-zinc-200 dark:border-[#242424] rounded-2xl p-1.5">
            <button
              type="button"
              onClick={() => {
                setClientTab('browse');
                clearNotices();
              }}
              className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                clientTab === 'browse'
                  ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{isEn ? 'Services' : 'تصفح الخدمات'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setClientTab('post_request');
                clearNotices();
              }}
              className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                clientTab === 'post_request'
                  ? 'bg-emerald-600 text-white'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>{isEn ? 'Post Request' : 'اطلب مشروعاً'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setClientTab('my_orders');
                clearNotices();
              }}
              className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-1.5 cursor-pointer ${
                clientTab === 'my_orders'
                  ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              <Inbox className="w-4 h-4" />
              <span>{isEn ? 'My Orders' : 'طلباتي'}</span>
              {myDeliveredClientCount > 0 && (
                <span className="font-mono-num px-1.5 py-0.5 rounded-md bg-emerald-500 text-white text-[10px]">
                  {myDeliveredClientCount}
                </span>
              )}
            </button>
          </div>

          {/* Client: Browse Services */}
          {clientTab === 'browse' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      isEn
                        ? 'Search video editing, coding, design...'
                        : 'ابحث عن مونتاج، برمجة، تصميم...'
                    }
                    className="w-full min-h-[42px] ps-10 pe-3.5 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as FreelanceCategory | 'all')
                  }
                  className="min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                >
                  <option value="all">{isEn ? 'All Skills' : 'جميع التخصصات'}</option>
                  {FREELANCE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isEn ? c.en : c.ar}
                    </option>
                  ))}
                </select>
              </div>

              {filteredServices.length === 0 ? (
                <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-8 text-center space-y-3">
                  <ShoppingBag className="w-8 h-8 mx-auto text-zinc-400" />
                  <p className="text-sm font-bold text-zinc-900 dark:text-white">
                    {isEn ? 'No services listed yet' : 'لا توجد خدمات معروضة حالياً'}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isEn
                      ? 'Post an open project request so freelancers can send you proposals!'
                      : 'انشر مشروعاً مفتوحاً وسيتقدم لك المستقلون بعروضهم فوراً!'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setClientTab('post_request')}
                    className="min-h-[40px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    {isEn ? 'Post a Request' : 'اطلب مشروعاً مفتوحاً'}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredServices.map((srv) => {
                    const meta = getFreelanceCategoryMeta(srv.category);
                    const Icon = meta.icon;
                    const isMine = srv.sellerUid === currentMemberUid;
                    return (
                      <div
                        key={srv.id}
                        className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-200 dark:bg-[#1e1e1e] text-zinc-800 dark:text-zinc-200 text-[11px] font-bold">
                              <Icon className="w-3.5 h-3.5" />
                              {isEn ? meta.en : meta.ar}
                            </span>
                            <span className="font-mono-num text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                              {formatU(srv.priceUollar)} uollar
                            </span>
                          </div>

                          <h3 className="text-base font-extrabold text-zinc-950 dark:text-white">
                            {srv.title}
                          </h3>
                          <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed line-clamp-3">
                            {srv.description}
                          </p>

                          <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-500 dark:text-zinc-400">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {srv.deliveryDays} {isEn ? 'day(s)' : 'يوم تسليم'}
                            </span>
                            {srv.completedCount > 0 && (
                              <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                                <BadgeCheck className="w-3.5 h-3.5" />
                                {srv.completedCount} {isEn ? 'done' : 'مكتمل'}
                              </span>
                            )}
                            {srv.portfolioUrl && (
                              <a
                                href={srv.portfolioUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 font-bold hover:underline"
                              >
                                <ExternalLink className="w-3 h-3" />
                                {isEn ? 'Portfolio' : 'أعمال'}
                              </a>
                            )}
                          </div>

                          <ContactBadges
                            telegramUrl={srv.telegramUrl}
                            whatsappUrl={srv.whatsappUrl}
                            walletUrl={srv.walletUrl}
                            isEn={isEn}
                          />
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-3 border-t border-zinc-200 dark:border-[#222222]">
                          <div className="flex items-center gap-2 min-w-0">
                            <UserAvatar
                              avatar={srv.sellerAvatar}
                              name={srv.sellerName}
                              size="xs"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-zinc-900 dark:text-white truncate">
                                {srv.sellerName}
                              </p>
                              <p dir="ltr" className="text-[10px] font-mono-num text-zinc-500 truncate">
                                @{srv.sellerUsername}
                              </p>
                            </div>
                          </div>

                          {isMine ? (
                            <span className="text-[11px] font-bold text-zinc-500">
                              {isEn ? 'Your service' : 'خدمتك'}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setOrderingService(srv);
                                setOrderBrief('');
                                clearNotices();
                              }}
                              className="min-h-[38px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shrink-0"
                            >
                              {isEn ? 'Order Now' : 'اطلب الخدمة'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Client: Post Open Request (Mostaql-style) */}
          {clientTab === 'post_request' && (
            <form
              onSubmit={handlePostRequest}
              className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <div>
                <h3 className="text-base font-extrabold text-zinc-950 dark:text-white">
                  {isEn ? 'Post an Open Project Request' : 'انشر طلباً أو مشروعاً مفتوحاً'}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {isEn
                    ? 'Freelancers will send you proposals with their price (max 100 uollar) and timeline.'
                    : 'اشرح اللي محتاجه وهتوصلك عروض من المستقلين بالمدة والسعر (الحد الأقصى 100 uollar).'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    {isEn ? 'Project Title' : 'عنوان المشروع'}
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={reqTitle}
                    onChange={(e) => setReqTitle(e.target.value)}
                    placeholder={
                      isEn
                        ? 'e.g. Edit a 60s YouTube Shorts video'
                        : 'مثال: مونتاج فيديو ريلز دقيقة واحدة مع ترجمة'
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    {isEn ? 'Category' : 'التخصص'}
                  </label>
                  <select
                    value={reqCat}
                    onChange={(e) => setReqCat(e.target.value as FreelanceCategory)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  >
                    {FREELANCE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {isEn ? c.en : c.ar}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  {isEn ? 'Project Details' : 'تفاصيل المشروع'}
                </label>
                <textarea
                  rows={4}
                  maxLength={1000}
                  value={reqDesc}
                  onChange={(e) => setReqDesc(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Describe exact deliverables, style, and goals...'
                      : 'اكتب المطلوب بالتفصيل، الأسلوب المفضل، وما تريد استلامه بالضبط...'
                  }
                  className="w-full p-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    {isEn ? 'Budget (1–100 uollar)' : 'الميزانية (من 1 إلى 100 uollar)'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    step="0.5"
                    value={reqBudget}
                    onChange={(e) => setReqBudget(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm font-mono-num text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    {isEn ? 'Expected Delivery (days)' : 'مدة التسليم المطلوبة (أيام)'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={reqDays}
                    onChange={(e) => setReqDays(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm font-mono-num text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#282828] p-3.5 space-y-2.5">
                <p className="text-xs font-bold text-zinc-900 dark:text-white">
                  {isEn
                    ? 'Contact links (at least one required)'
                    : 'روابط التواصل (مطلوب واحد على الأقل)'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-sky-700 dark:text-sky-300">
                      {isEn ? 'Telegram (@username or t.me link)' : 'تيليجرام (@username أو رابط t.me)'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      maxLength={200}
                      value={reqTelegram}
                      onChange={(e) => setReqTelegram(e.target.value)}
                      placeholder="@username / https://t.me/..."
                      className="w-full min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-300 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                      {isEn ? 'WhatsApp (phone with code or wa.me)' : 'واتساب (الرقم بكود الدولة أو رابط wa.me)'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      maxLength={200}
                      value={reqWhatsapp}
                      onChange={(e) => setReqWhatsapp(e.target.value)}
                      placeholder="+2010... / https://wa.me/..."
                      className="w-full min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-300 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={busyId === 'create_request'}
                className="min-h-[46px] px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                <span>
                  {busyId === 'create_request'
                    ? isEn
                      ? 'Posting...'
                      : 'جارٍ النشر...'
                    : isEn
                    ? 'Publish Request'
                    : 'نشر المشروع'}
                </span>
              </button>
            </form>
          )}

          {/* Client: My Requests & Orders */}
          {clientTab === 'my_orders' && (
            <div className="space-y-6">
              {/* Orders placed */}
              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-zinc-950 dark:text-white">
                  {isEn ? 'Active & Past Orders' : 'طلبات الخدمات الجارية والسابقة'} (
                  {myClientOrders.length})
                </h3>
                {myClientOrders.length === 0 ? (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 p-4 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424]">
                    {isEn ? 'You have not ordered any service yet.' : 'لم تطلب أي خدمة بعد.'}
                  </p>
                ) : (
                  myClientOrders.map((order) => {
                    const badge = statusBadge(order.status);
                    return (
                      <div
                        key={order.id}
                        className="rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] p-4 sm:p-5 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1">
                            <h4 className="text-sm sm:text-base font-extrabold text-zinc-950 dark:text-white">
                              {order.title}
                            </h4>
                            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                              {isEn ? 'Freelancer:' : 'المنفّذ:'}{' '}
                              <span className="font-bold text-zinc-800 dark:text-zinc-200">
                                {order.freelancerName}
                              </span>{' '}
                              · {order.deliveryDays} {isEn ? 'd' : 'يوم'} ·{' '}
                              {formatTimestampLocalized(order.createdAt, lang)}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${badge.cls}`}>
                              {badge.label}
                            </span>
                            <span className="font-mono-num text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                              {formatU(order.priceUollar)} uollar
                            </span>
                          </div>
                        </div>

                        <ContactBadges
                          telegramUrl={order.freelancerTelegramUrl}
                          whatsappUrl={order.freelancerWhatsappUrl}
                          walletUrl={order.freelancerWalletUrl}
                          isEn={isEn}
                        />

                        <p className="text-xs text-zinc-600 dark:text-zinc-400 bg-white dark:bg-[#141414] rounded-xl p-3 border border-zinc-200 dark:border-[#262626]">
                          <strong className="text-zinc-900 dark:text-white">
                            {isEn ? 'Brief: ' : 'تفاصيل الطلب: '}
                          </strong>
                          {order.brief}
                        </p>

                        {(order.deliveryNote || order.previewImage || order.previewLink) && (
                          <div className="text-xs bg-violet-500/10 border border-violet-500/30 rounded-xl p-3.5 space-y-2.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="font-bold text-violet-700 dark:text-violet-300 inline-flex items-center gap-1.5">
                                <ShieldCheck className="w-4 h-4" />
                                <span>
                                  {isEn
                                    ? 'Watermarked Preview (Anti-Scam Protection)'
                                    : 'معاينة العمل (محمية بعلامة مائية قبل الدفع)'}
                                </span>
                              </p>
                              {order.watermarkConfirmed && (
                                <span className="px-2 py-0.5 rounded-md bg-violet-500/20 text-violet-700 dark:text-violet-200 text-[10px] font-bold">
                                  {isEn ? 'Watermarked ✓' : 'علامة مائية مؤكدة ✓'}
                                </span>
                              )}
                            </div>

                            {order.deliveryNote && (
                              <p className="text-zinc-800 dark:text-zinc-200 whitespace-pre-wrap">
                                {order.deliveryNote}
                              </p>
                            )}

                            {order.previewImage && (
                              <div
                                className="relative overflow-hidden rounded-xl border border-violet-500/30 bg-black select-none max-w-md"
                                onContextMenu={(e) => e.preventDefault()}
                              >
                                <img
                                  src={order.previewImage}
                                  alt={isEn ? 'Watermarked preview' : 'معاينة بعلامة مائية'}
                                  draggable={false}
                                  className="w-full h-auto block pointer-events-none select-none"
                                />
                              </div>
                            )}

                            {order.previewLink && (
                              <a
                                href={order.previewLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-violet-600 text-white text-xs font-bold hover:bg-violet-700"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>
                                  {isEn
                                    ? 'Open Watermarked Preview Link'
                                    : 'فتح رابط المعاينة ذات العلامة المائية'}
                                </span>
                              </a>
                            )}
                          </div>
                        )}

                        {order.status === 'payment_pending_confirm' && (
                          <div className="rounded-xl bg-amber-500/12 border border-amber-500/40 p-3 text-xs space-y-1.5 text-amber-800 dark:text-amber-200">
                            <p className="font-bold flex items-center gap-1.5">
                              <Clock className="w-4 h-4" />
                              <span>
                                {isEn
                                  ? 'Waiting for freelancer to confirm your real-money transfer.'
                                  : 'بانتظار تأكيد صاحب الخدمة لاستلام الفلوس الحقيقية (وبعدها يرجعلك رصيد uollar المحجوز تلقائياً).'}
                              </span>
                            </p>
                            {order.paymentProofNote && (
                              <p className="text-[11px] opacity-90">
                                {isEn ? 'Reference:' : 'مرجع التحويل:'} {order.paymentProofNote}
                              </p>
                            )}
                          </div>
                        )}

                        {order.status === 'completed' && (
                          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 text-xs space-y-2">
                            <p className="font-bold text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4" />
                              <span>
                                {order.paymentMethod === 'real_money'
                                  ? isEn
                                    ? 'Paid via Real Money (confirmed by freelancer)'
                                    : 'تم السداد بفلوس حقيقية (مؤكد من صاحب الخدمة)'
                                  : isEn
                                  ? 'Paid via uollar'
                                  : 'تم السداد عبر uollar'}
                              </span>
                            </p>
                            {order.deliveryLink ? (
                              <a
                                href={order.deliveryLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
                                <span>
                                  {isEn
                                    ? 'Download Final Clean Work (No Watermark)'
                                    : 'تحميل النسخة النهائية (بدون علامة مائية)'}
                                </span>
                              </a>
                            ) : (
                              <p className="text-[11px] text-zinc-600 dark:text-zinc-300">
                                {isEn
                                  ? 'Waiting for the freelancer to attach the clean final file link (or reach them via Telegram/WhatsApp above).'
                                  : 'بانتظار إرسال صاحب الخدمة رابط الملف النهائي بدون علامة مائية (تقدر تكلمه تيليجرام أو واتساب بالأعلى).'}
                              </p>
                            )}
                          </div>
                        )}

                        <div className="flex flex-wrap gap-2">
                          {order.status === 'delivered' && (
                            <button
                              type="button"
                              disabled={busyId === order.id}
                              onClick={() => {
                                setApprovingOrder(order);
                                setSelectedPayMethod(null);
                                setPaymentProofNote('');
                                clearNotices();
                              }}
                              className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <CheckCircle2 className="w-4 h-4" />
                              <span>
                                {isEn
                                  ? 'I Like It — Choose Payment Method'
                                  : 'أعجبني المشروع — اختر طريقة الدفع'}
                              </span>
                            </button>
                          )}

                          {order.status === 'pending' && (
                            <button
                              type="button"
                              disabled={busyId === order.id}
                              onClick={async () => {
                                setBusyId(order.id);
                                const err = await onCancelOrder(order);
                                if (err) setFormError(err);
                                else
                                  setFormSuccess(
                                    isEn
                                      ? 'Order cancelled & uollar refunded.'
                                      : 'تم إلغاء الطلب واسترجاع المبلغ لحسابك.'
                                  );
                                setBusyId(null);
                              }}
                              className="min-h-[38px] px-3 rounded-xl border border-red-300 dark:border-red-900/60 text-xs font-bold text-red-600 dark:text-red-400 cursor-pointer"
                            >
                              {isEn ? 'Cancel & Refund' : 'إلغاء واسترجاع'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* My Open Requests */}
              <div className="space-y-3">
                <h3 className="text-sm font-extrabold text-zinc-950 dark:text-white">
                  {isEn ? 'My Posted Projects' : 'مشاريعي المفتوحة'} ({myRequests.length})
                </h3>
                {myRequests.length === 0 ? (
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 p-4 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424]">
                    {isEn ? 'No open requests yet.' : 'لم تنشر أي مشروع مفتوح بعد.'}
                  </p>
                ) : (
                  myRequests.map((reqItem) => {
                    const isOpenBids = viewingBidsRequestId === reqItem.id;
                    return (
                      <div
                        key={reqItem.id}
                        className="rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h4 className="text-sm font-extrabold text-zinc-950 dark:text-white">
                              {reqItem.title}
                            </h4>
                            <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                              {formatU(reqItem.budgetUollar)} uollar · {reqItem.deliveryDays}{' '}
                              {isEn ? 'days' : 'يوم'} · {reqItem.bidCount}{' '}
                              {isEn ? 'proposals' : 'عروض'} ·{' '}
                              {reqItem.status === 'open'
                                ? isEn
                                  ? 'Open'
                                  : 'مفتوح'
                                : isEn
                                ? 'Assigned'
                                : 'تم الترسية'}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setViewingBidsRequestId(isOpenBids ? null : reqItem.id)
                              }
                              className="min-h-[34px] px-3 rounded-lg bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold cursor-pointer"
                            >
                              {isOpenBids
                                ? isEn
                                  ? 'Hide Bids'
                                  : 'إخفاء العروض'
                                : isEn
                                ? `View Bids (${reqItem.bidCount})`
                                : `العروض (${reqItem.bidCount})`}
                            </button>
                            {confirmDeleteId === reqItem.id ? (
                              <>
                                <button
                                  type="button"
                                  onClick={async () => {
                                    await onDeleteRequest(reqItem);
                                    setConfirmDeleteId(null);
                                  }}
                                  className="min-h-[34px] px-2.5 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
                                >
                                  {isEn ? 'Confirm' : 'تأكيد'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="min-h-[34px] px-2.5 rounded-lg border border-zinc-300 dark:border-[#2c2c2c] text-xs font-bold cursor-pointer"
                                >
                                  {isEn ? 'No' : 'لا'}
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(reqItem.id)}
                                className="min-h-[34px] px-2.5 rounded-lg border border-zinc-300 dark:border-[#2c2c2c] text-red-600 dark:text-red-400 text-xs font-bold cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {isOpenBids && (
                          <div className="border-t border-zinc-200 dark:border-[#242424] pt-3 space-y-2">
                            {activeBidsForViewedRequest.length === 0 ? (
                              <p className="text-xs text-zinc-500">
                                {isEn
                                  ? 'No proposals received yet.'
                                  : 'لم تصلك عروض على هذا المشروع بعد.'}
                              </p>
                            ) : (
                              activeBidsForViewedRequest.map((bid) => (
                                <div
                                  key={bid.id}
                                  className="rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#262626] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                >
                                  <div className="space-y-1 min-w-0">
                                    <p className="text-xs font-bold text-zinc-950 dark:text-white">
                                      {bid.freelancerName}{' '}
                                      <span dir="ltr" className="font-mono-num text-zinc-500">
                                        @{bid.freelancerUsername}
                                      </span>
                                    </p>
                                    <p className="text-xs text-zinc-600 dark:text-zinc-400">
                                      {bid.message}
                                    </p>
                                    <p className="text-[11px] font-mono-num font-bold text-emerald-600 dark:text-emerald-400">
                                      {formatU(bid.priceUollar)} uollar · {bid.deliveryDays}{' '}
                                      {isEn ? 'days' : 'يوم'}
                                    </p>
                                    <ContactBadges
                                      telegramUrl={bid.telegramUrl}
                                      whatsappUrl={bid.whatsappUrl}
                                      walletUrl={bid.walletUrl}
                                      isEn={isEn}
                                    />
                                  </div>
                                  {reqItem.status === 'open' && bid.status === 'pending' && (
                                    <button
                                      type="button"
                                      disabled={busyId === `accept_${bid.id}`}
                                      onClick={async () => {
                                        setBusyId(`accept_${bid.id}`);
                                        const err = await onAcceptBid(reqItem, bid);
                                        if (err) setFormError(err);
                                        else {
                                          setFormSuccess(
                                            isEn
                                              ? 'Proposal accepted! Order created in escrow.'
                                              : 'تم قبول العرض وإنشاء طلب محمي في حسابك!'
                                          );
                                          setViewingBidsRequestId(null);
                                        }
                                        setBusyId(null);
                                      }}
                                      className="min-h-[36px] px-3.5 rounded-lg bg-emerald-600 text-white text-xs font-bold shrink-0 cursor-pointer"
                                    >
                                      {isEn ? 'Accept Bid' : 'قبول العرض'}
                                    </button>
                                  )}
                                  {bid.status === 'accepted' && (
                                    <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
                                      {isEn ? 'Accepted' : 'مقبول'}
                                    </span>
                                  )}
                                </div>
                              ))
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </>
      )}

      {/* ================================================================= */}
      {/* FREELANCER MODE («عايز أشتغل»)                                     */}
      {/* ================================================================= */}
      {roleMode === 'freelancer' && (
        <>
          <div className="flex flex-wrap gap-2 bg-zinc-100 dark:bg-[#111111] border border-zinc-200 dark:border-[#242424] rounded-2xl p-1.5">
            <button
              type="button"
              onClick={() => {
                setWorkerTab('open_requests');
                clearNotices();
              }}
              className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                workerTab === 'open_requests'
                  ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              <Briefcase className="w-4 h-4" />
              <span>{isEn ? 'Open Projects' : 'مشاريع مفتوحة'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setWorkerTab('my_services');
                clearNotices();
              }}
              className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                workerTab === 'my_services'
                  ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>{isEn ? 'My Services' : 'خدماتي'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setWorkerTab('add_service');
                clearNotices();
              }}
              className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                workerTab === 'add_service'
                  ? 'bg-emerald-600 text-white'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              <Plus className="w-4 h-4" />
              <span>{isEn ? 'Add Service' : 'إضافة خدمة'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setWorkerTab('work_orders');
                clearNotices();
              }}
              className={`flex-1 min-h-[42px] px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                workerTab === 'work_orders'
                  ? 'bg-zinc-950 text-white dark:bg-white dark:text-black'
                  : 'text-zinc-600 dark:text-zinc-300'
              }`}
            >
              <Inbox className="w-4 h-4" />
              <span>{isEn ? 'Incoming Work' : 'الطلبات الواردة'}</span>
              {myPendingWorkCount > 0 && (
                <span className="font-mono-num px-1.5 py-0.5 rounded-md bg-emerald-500 text-white text-[10px]">
                  {myPendingWorkCount}
                </span>
              )}
            </button>
          </div>

          {/* Worker: Open Projects (Mostaql-style) */}
          {workerTab === 'open_requests' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-2.5">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-zinc-400 absolute top-1/2 -translate-y-1/2 start-3.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={
                      isEn ? 'Search open client projects...' : 'ابحث في المشاريع المفتوحة...'
                    }
                    className="w-full min-h-[42px] ps-10 pe-3.5 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as FreelanceCategory | 'all')
                  }
                  className="min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] text-sm text-zinc-950 dark:text-white"
                >
                  <option value="all">{isEn ? 'All Skills' : 'جميع التخصصات'}</option>
                  {FREELANCE_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isEn ? c.en : c.ar}
                    </option>
                  ))}
                </select>
              </div>

              {filteredOpenRequests.length === 0 ? (
                <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-8 text-center space-y-2">
                  <Briefcase className="w-8 h-8 mx-auto text-zinc-400" />
                  <p className="text-sm font-bold text-zinc-900 dark:text-white">
                    {isEn ? 'No open projects right now' : 'لا توجد مشاريع مفتوحة حالياً'}
                  </p>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400">
                    {isEn
                      ? 'Add your own service so clients can hire you directly!'
                      : 'أضف خدمتك الآن ليطلبها العملاء مباشرة!'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setWorkerTab('add_service')}
                    className="mt-2 min-h-[40px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    {isEn ? 'Add a Service' : 'إضافة خدمتي'}
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredOpenRequests.map((reqItem) => {
                    const meta = getFreelanceCategoryMeta(reqItem.category);
                    const Icon = meta.icon;
                    const isMine = reqItem.clientUid === currentMemberUid;
                    return (
                      <div
                        key={reqItem.id}
                        className="rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] p-5 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-zinc-200 dark:bg-[#1e1e1e] text-zinc-800 dark:text-zinc-200 text-[10px] font-bold">
                              <Icon className="w-3 h-3" />
                              {isEn ? meta.en : meta.ar}
                            </span>
                            <h3 className="text-base font-extrabold text-zinc-950 dark:text-white">
                              {reqItem.title}
                            </h3>
                          </div>
                          <span className="font-mono-num text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                            {isEn ? 'Budget:' : 'الميزانية:'} {formatU(reqItem.budgetUollar)}{' '}
                            uollar
                          </span>
                        </div>

                        <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                          {reqItem.description}
                        </p>

                        <ContactBadges
                          telegramUrl={reqItem.telegramUrl}
                          whatsappUrl={reqItem.whatsappUrl}
                          isEn={isEn}
                        />

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-200 dark:border-[#222222]">
                          <div className="text-[11px] text-zinc-500 dark:text-zinc-400 flex flex-wrap items-center gap-2">
                            <span className="font-bold text-zinc-800 dark:text-zinc-200">
                              {reqItem.clientName}
                            </span>
                            <span>·</span>
                            <span>
                              {reqItem.deliveryDays} {isEn ? 'days' : 'يوم'}
                            </span>
                            <span>·</span>
                            <span>
                              {reqItem.bidCount} {isEn ? 'bids' : 'عروض'}
                            </span>
                          </div>

                          {!isMine ? (
                            <button
                              type="button"
                              onClick={() => {
                                setBiddingRequest(reqItem);
                                setBidPrice(String(Math.min(100, reqItem.budgetUollar)));
                                setBidDays(String(reqItem.deliveryDays));
                                setBidMessage('');
                                clearNotices();
                              }}
                              className="min-h-[36px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                            >
                              {isEn ? 'Send Proposal' : 'قدّم عرضك'}
                            </button>
                          ) : (
                            <span className="text-[11px] font-bold text-zinc-500">
                              {isEn ? 'Your request' : 'مشروعك'}
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Worker: Add Service (Khamsat-style) */}
          {workerTab === 'add_service' && (
            <form
              onSubmit={handlePublishService}
              className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4"
            >
              <div>
                <h3 className="text-base font-extrabold text-zinc-950 dark:text-white">
                  {isEn ? 'Offer a Service (Max 100 uollar)' : 'أضف خدمتك (بحد أقصى 100 uollar)'}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {isEn
                    ? 'Showcase what you can do — video editing, coding, logos, tutoring & more.'
                    : 'اعرض مهارتك للعملاء مقابل سعر من 1 إلى 100 uollar.'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    {isEn ? 'Service Title' : 'عنوان الخدمة'}
                  </label>
                  <input
                    type="text"
                    maxLength={100}
                    value={srvTitle}
                    onChange={(e) => setSrvTitle(e.target.value)}
                    placeholder={
                      isEn
                        ? 'e.g. I will edit your TikTok/Reels video cleanly'
                        : 'مثال: سأقوم بمونتاج فيديو تيك توك أو ريلز باحترافية'
                    }
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    {isEn ? 'Skill Category' : 'التخصص'}
                  </label>
                  <select
                    value={srvCat}
                    onChange={(e) => setSrvCat(e.target.value as FreelanceCategory)}
                    className="w-full min-h-[44px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  >
                    {FREELANCE_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {isEn ? c.en : c.ar}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  {isEn ? 'Service Description' : 'وصف الخدمة وما ستحصل عليه العميل'}
                </label>
                <textarea
                  rows={4}
                  maxLength={1000}
                  value={srvDesc}
                  onChange={(e) => setSrvDesc(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Explain what is included, revisions, formats...'
                      : 'اشرح بالتفصيل ما يشمله السعر، عدد التعديلات، وصيغة التسليم...'
                  }
                  className="w-full p-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    {isEn ? 'Price (1–100 uollar)' : 'السعر (1 إلى 100 uollar)'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    step="0.5"
                    value={srvPrice}
                    onChange={(e) => setSrvPrice(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm font-mono-num text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    {isEn ? 'Delivery Days (1–30)' : 'مدة التسليم (أيام)'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={srvDays}
                    onChange={(e) => setSrvDays(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm font-mono-num text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                    {isEn ? 'Portfolio Link (optional)' : 'رابط نماذج أعمال (اختياري)'}
                  </label>
                  <input
                    type="url"
                    dir="ltr"
                    maxLength={400}
                    value={srvUrl}
                    onChange={(e) => setSrvUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div className="rounded-xl bg-white dark:bg-[#141414] border border-zinc-200 dark:border-[#282828] p-3.5 space-y-3">
                <p className="text-xs font-bold text-zinc-900 dark:text-white flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 text-amber-500" />
                  <span>
                    {isEn
                      ? 'Contact Links & Mandatory Wallet Link'
                      : 'روابط التواصل ورابط المحفظة (إجباري)'}
                  </span>
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-sky-700 dark:text-sky-300">
                      {isEn ? 'Telegram (@username or t.me link)' : 'تيليجرام (@username أو رابط t.me)'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      maxLength={200}
                      value={srvTelegram}
                      onChange={(e) => setSrvTelegram(e.target.value)}
                      placeholder="@username / https://t.me/..."
                      className="w-full min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-300 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                      {isEn ? 'WhatsApp (phone with code or wa.me)' : 'واتساب (الرقم بكود الدولة أو رابط wa.me)'}
                    </label>
                    <input
                      type="text"
                      dir="ltr"
                      maxLength={200}
                      value={srvWhatsapp}
                      onChange={(e) => setSrvWhatsapp(e.target.value)}
                      placeholder="+2010... / https://wa.me/..."
                      className="w-full min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-300 dark:border-[#2c2c2c] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-amber-700 dark:text-amber-300">
                    {isEn
                      ? 'Your Wallet / Payment Link (REQUIRED — https://...)'
                      : 'رابط محفظتك لاستلام الفلوس الحقيقية (إجباري — https://...)'}
                  </label>
                  <input
                    type="url"
                    required
                    dir="ltr"
                    maxLength={400}
                    value={srvWallet}
                    onChange={(e) => setSrvWallet(e.target.value)}
                    placeholder="https://paypal.me/... أو رابط إنستاباي / محفظتك"
                    className="w-full min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#0e0e0e] border border-amber-400/60 dark:border-amber-500/40 text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-amber-500"
                  />
                  <p className="text-[10px] text-zinc-500">
                    {isEn
                      ? 'Required so clients can pay real money directly or as a backup option.'
                      : 'مطلوب لظروف الدفع الخارجي إذا اختار طالب الخدمة تحويل فلوس حقيقية.'}
                  </p>
                </div>
              </div>

              <button
                type="submit"
                disabled={busyId === 'create_service'}
                className="min-h-[46px] px-6 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {busyId === 'create_service'
                    ? isEn
                      ? 'Publishing...'
                      : 'جارٍ النشر...'
                    : isEn
                    ? 'Publish Service'
                    : 'نشر الخدمة'}
                </span>
              </button>
            </form>
          )}

          {/* Worker: My Services */}
          {workerTab === 'my_services' && (
            <div className="space-y-3">
              {myServices.length === 0 ? (
                <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-8 text-center space-y-2">
                  <ShoppingBag className="w-8 h-8 mx-auto text-zinc-400" />
                  <p className="text-sm font-bold text-zinc-900 dark:text-white">
                    {isEn ? 'No services published yet' : 'لم تنشر أي خدمة بعد'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setWorkerTab('add_service')}
                    className="mt-2 min-h-[40px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                  >
                    {isEn ? 'Add First Service' : 'أضف أول خدمة'}
                  </button>
                </div>
              ) : (
                myServices.map((srv) => (
                  <div
                    key={srv.id}
                    className="rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-extrabold text-zinc-950 dark:text-white truncate">
                          {srv.title}
                        </h4>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            srv.active
                              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                              : 'bg-zinc-200 dark:bg-[#222222] text-zinc-600 dark:text-zinc-400'
                          }`}
                        >
                          {srv.active
                            ? isEn
                              ? 'Active'
                              : 'نشطة'
                            : isEn
                            ? 'Paused'
                            : 'متوقفة'}
                        </span>
                      </div>
                      <p className="text-[11px] font-mono-num text-zinc-500 dark:text-zinc-400">
                        {formatU(srv.priceUollar)} uollar · {srv.deliveryDays}{' '}
                        {isEn ? 'd' : 'يوم'} · {srv.completedCount}{' '}
                        {isEn ? 'orders done' : 'طلب مكتمل'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleServiceActive(srv, !srv.active)}
                        className="min-h-[34px] px-3 rounded-lg border border-zinc-300 dark:border-[#2c2c2c] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {srv.active ? (
                          <ToggleRight className="w-4 h-4 text-emerald-500" />
                        ) : (
                          <ToggleLeft className="w-4 h-4 text-zinc-400" />
                        )}
                        <span>
                          {srv.active
                            ? isEn
                              ? 'Pause'
                              : 'إيقاف مؤقت'
                            : isEn
                            ? 'Activate'
                            : 'تفعيل'}
                        </span>
                      </button>
                      {(isAdmin || canModerate || srv.sellerUid === currentMemberUid) && (
                        <button
                          type="button"
                          onClick={() => onDeleteService(srv)}
                          className="min-h-[34px] px-2.5 rounded-lg border border-zinc-300 dark:border-[#2c2c2c] text-red-600 dark:text-red-400 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Worker: Incoming Orders */}
          {workerTab === 'work_orders' && (
            <div className="space-y-3">
              {myWorkOrders.length === 0 ? (
                <div className="bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] rounded-2xl p-8 text-center">
                  <p className="text-sm font-bold text-zinc-900 dark:text-white">
                    {isEn ? 'No incoming orders yet' : 'لا توجد طلبات واردة بعد'}
                  </p>
                </div>
              ) : (
                myWorkOrders.map((order) => {
                  const badge = statusBadge(order.status);
                  return (
                    <div
                      key={order.id}
                      className="rounded-2xl bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#242424] p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h4 className="text-sm sm:text-base font-extrabold text-zinc-950 dark:text-white">
                            {order.title}
                          </h4>
                          <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                            {isEn ? 'Client:' : 'العميل:'}{' '}
                            <span className="font-bold text-zinc-800 dark:text-zinc-200">
                              {order.clientName}
                            </span>{' '}
                            · {order.deliveryDays} {isEn ? 'days' : 'يوم'}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-1 rounded-lg text-[11px] font-bold ${badge.cls}`}>
                            {badge.label}
                          </span>
                          <span className="font-mono-num text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                            +{formatU(order.priceUollar)} uollar
                          </span>
                        </div>
                      </div>

                      <ContactBadges
                        telegramUrl={order.clientTelegramUrl}
                        whatsappUrl={order.clientWhatsappUrl}
                        isEn={isEn}
                      />

                      <p className="text-xs text-zinc-600 dark:text-zinc-400 bg-white dark:bg-[#141414] rounded-xl p-3 border border-zinc-200 dark:border-[#262626]">
                        {order.brief}
                      </p>

                      {order.status === 'payment_pending_confirm' && (
                        <div className="rounded-xl bg-amber-500/12 border border-amber-500/40 p-3.5 space-y-3 text-xs">
                          <div className="space-y-1 text-amber-800 dark:text-amber-200">
                            <p className="font-extrabold flex items-center gap-1.5">
                              <Banknote className="w-4 h-4" />
                              <span>
                                {isEn
                                  ? 'Client says they sent REAL MONEY to your wallet!'
                                  : 'العميل أرسل فلوس حقيقية لمحفظتك — راجع وتأكد قبل الإتمام!'}
                              </span>
                            </p>
                            {order.paymentProofNote && (
                              <p className="text-[11px]">
                                {isEn ? 'Transfer note / ref:' : 'ملاحظة أو رقم العملية:'}{' '}
                                <strong>{order.paymentProofNote}</strong>
                              </p>
                            )}
                          </div>

                          <div className="space-y-1">
                            <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                              {isEn
                                ? 'Final Clean File Link (no watermark, optional now)'
                                : 'رابط الملف النهائي النظيف (بدون علامة مائية — يمكنك إضافته الآن أو بعدها)'}
                            </label>
                            <input
                              type="url"
                              dir="ltr"
                              maxLength={400}
                              value={finalLinksByOrder[order.id] ?? order.deliveryLink ?? ''}
                              onChange={(e) =>
                                setFinalLinksByOrder((prev) => ({
                                  ...prev,
                                  [order.id]: e.target.value,
                                }))
                              }
                              placeholder="https://..."
                              className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#303030] text-xs text-zinc-950 dark:text-white"
                            />
                          </div>

                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              disabled={busyId === order.id}
                              onClick={async () => {
                                const link = (finalLinksByOrder[order.id] ?? '').trim();
                                if (link && !isValidSafeHttpsUrl(link)) {
                                  setFormError(
                                    isEn
                                      ? 'Final link must start with https://'
                                      : 'الرابط النهائي يجب أن يبدأ بـ https://'
                                  );
                                  return;
                                }
                                setBusyId(order.id);
                                const err = await onConfirmRealMoneyReceived(
                                  order,
                                  link || undefined
                                );
                                if (err) setFormError(err);
                                else
                                  setFormSuccess(
                                    isEn
                                      ? 'Real-money payment confirmed! Order completed.'
                                      : 'تم تأكيد استلام الفلوس الحقيقية وإكمال الطلب بنجاح!'
                                  );
                                setBusyId(null);
                              }}
                              className="min-h-[38px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                            >
                              {isEn
                                ? 'Confirm Received Real Money'
                                : 'تأكيد استلام الفلوس الحقيقية'}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === order.id}
                              onClick={async () => {
                                setBusyId(order.id);
                                const err = await onRejectRealMoneyReceived(order);
                                if (err) setFormError(err);
                                setBusyId(null);
                              }}
                              className="min-h-[38px] px-3 rounded-xl border border-red-300 dark:border-red-900/60 text-xs font-bold text-red-600 dark:text-red-400 cursor-pointer"
                            >
                              {isEn ? 'Not Received Yet' : 'لم أستلم بعد — إرجاع'}
                            </button>
                          </div>
                        </div>
                      )}

                      {order.status === 'completed' && (
                        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3 space-y-2 text-xs">
                          <p className="font-bold text-emerald-700 dark:text-emerald-300">
                            {order.paymentMethod === 'real_money'
                              ? isEn
                                ? 'Paid via Real Money — share clean final file below:'
                                : 'تم الدفع بفلوس حقيقية — أرسل رابط الملف النهائي بدون علامة مائية:'
                              : isEn
                              ? 'Paid via uollar — share clean final file below:'
                              : 'تم الدفع بـ uollar — أرسل رابط الملف النهائي بدون علامة مائية:'}
                          </p>
                          <div className="flex flex-col sm:flex-row gap-2">
                            <input
                              type="url"
                              dir="ltr"
                              maxLength={400}
                              value={finalLinksByOrder[order.id] ?? order.deliveryLink ?? ''}
                              onChange={(e) =>
                                setFinalLinksByOrder((prev) => ({
                                  ...prev,
                                  [order.id]: e.target.value,
                                }))
                              }
                              placeholder="https://drive.google.com/..."
                              className="flex-1 min-h-[38px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#303030] text-xs text-zinc-950 dark:text-white"
                            />
                            <button
                              type="button"
                              disabled={busyId === `final_${order.id}`}
                              onClick={async () => {
                                const link = (
                                  finalLinksByOrder[order.id] ??
                                  order.deliveryLink ??
                                  ''
                                ).trim();
                                if (!link || !isValidSafeHttpsUrl(link)) {
                                  setFormError(
                                    isEn
                                      ? 'Enter a valid https:// final file link.'
                                      : 'أدخل رابط ملف نهائي يبدأ بـ https://'
                                  );
                                  return;
                                }
                                setBusyId(`final_${order.id}`);
                                const err = await onSendFinalDeliveryLink(order, link);
                                if (err) setFormError(err);
                                else
                                  setFormSuccess(
                                    isEn
                                      ? 'Clean final file link sent to client!'
                                      : 'تم إرسال الرابط النهائي بدون علامة مائية للعميل!'
                                  );
                                setBusyId(null);
                              }}
                              className="min-h-[38px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer shrink-0"
                            >
                              {isEn ? 'Send Final Link' : 'إرسال النسخة النهائية'}
                            </button>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-wrap gap-2">
                        {order.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              disabled={busyId === order.id}
                              onClick={async () => {
                                setBusyId(order.id);
                                const err = await onFreelancerAcceptOrder(order);
                                if (err) setFormError(err);
                                else
                                  setFormSuccess(
                                    isEn
                                      ? 'Order accepted! Start working.'
                                      : 'تم قبول الطلب! يمكنك البدء الآن.'
                                  );
                                setBusyId(null);
                              }}
                              className="min-h-[38px] px-4 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                            >
                              {isEn ? 'Accept Order' : 'قبول وبدء العمل'}
                            </button>
                            <button
                              type="button"
                              disabled={busyId === order.id}
                              onClick={async () => {
                                setBusyId(order.id);
                                await onCancelOrder(order);
                                setBusyId(null);
                              }}
                              className="min-h-[38px] px-3 rounded-xl border border-red-300 dark:border-red-900/60 text-xs font-bold text-red-600 dark:text-red-400 cursor-pointer"
                            >
                              {isEn ? 'Decline' : 'رفض الطلب'}
                            </button>
                          </>
                        )}

                        {(order.status === 'in_progress' || order.status === 'delivered') && (
                          <button
                            type="button"
                            onClick={() => {
                              setDeliveringOrder(order);
                              setDeliveryNote(order.deliveryNote || '');
                              setPreviewImage(order.previewImage || '');
                              setPreviewLink(order.previewLink || '');
                              setDeliveryWalletUrl(order.freelancerWalletUrl || '');
                              setWatermarkConfirmed(Boolean(order.watermarkConfirmed));
                              clearNotices();
                            }}
                            className="min-h-[38px] px-4 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
                          >
                            <ShieldCheck className="w-4 h-4" />
                            <span>
                              {order.status === 'delivered'
                                ? isEn
                                  ? 'Update Watermarked Preview'
                                  : 'تحديث المعاينة المحمية'
                                : isEn
                                ? 'Send Watermarked Preview'
                                : 'إرسال معاينة بعلامة مائية'}
                            </span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}
        </>
      )}

      {/* ================================================================= */}
      {/* MODALS (Order Service / Submit Proposal / Deliver Work)            */}
      {/* ================================================================= */}
      {orderingService && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleConfirmOrderService}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111111] border border-zinc-200 dark:border-[#2c2c2c] p-5 sm:p-6 space-y-4 my-auto"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-zinc-950 dark:text-white">
                  {isEn ? 'Order Service' : 'تأكيد طلب الخدمة'}
                </h3>
                <p className="text-xs text-zinc-500">{orderingService.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setOrderingService(null)}
                className="p-1 text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-zinc-50 dark:bg-[#181818] text-xs flex items-center justify-between font-mono-num">
              <span className="text-zinc-600 dark:text-zinc-400">
                {isEn ? 'Price (held in escrow)' : 'السعر (محجوز بأمان)'}
              </span>
              <span className="font-extrabold text-emerald-600 dark:text-emerald-400">
                {formatU(orderingService.priceUollar)} uollar
              </span>
            </div>

            <ContactBadges
              telegramUrl={orderingService.telegramUrl}
              whatsappUrl={orderingService.whatsappUrl}
              walletUrl={orderingService.walletUrl}
              isEn={isEn}
            />

            <div className="space-y-1">
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                {isEn ? 'Project Brief' : 'تفاصيل طلبك للمستقل'}
              </label>
              <textarea
                rows={3}
                maxLength={1000}
                value={orderBrief}
                onChange={(e) => setOrderBrief(e.target.value)}
                placeholder={
                  isEn
                    ? 'Explain exactly what you need delivered...'
                    : 'اشرح المطلوب، الروابط أو الملفات، وأي ملاحظات مهمة...'
                }
                className="w-full p-3 rounded-xl bg-zinc-50 dark:bg-[#181818] border border-zinc-300 dark:border-[#303030] text-sm text-zinc-950 dark:text-white focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-sky-700 dark:text-sky-300">
                  {isEn ? 'Your Telegram' : 'تيليجرام الخاص بك'}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  maxLength={200}
                  value={orderTelegram}
                  onChange={(e) => setOrderTelegram(e.target.value)}
                  placeholder="@username / t.me/..."
                  className="w-full min-h-[40px] px-3 rounded-xl bg-zinc-50 dark:bg-[#181818] border border-zinc-300 dark:border-[#303030] text-xs text-zinc-950 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  {isEn ? 'Your WhatsApp' : 'واتساب الخاص بك'}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  maxLength={200}
                  value={orderWhatsapp}
                  onChange={(e) => setOrderWhatsapp(e.target.value)}
                  placeholder="+2010... / wa.me/..."
                  className="w-full min-h-[40px] px-3 rounded-xl bg-zinc-50 dark:bg-[#181818] border border-zinc-300 dark:border-[#303030] text-xs text-zinc-950 dark:text-white"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setOrderingService(null)}
                className="min-h-[40px] px-4 rounded-xl border border-zinc-300 dark:border-[#2c2c2c] text-xs font-bold cursor-pointer"
              >
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              <button
                type="submit"
                disabled={busyId === `order_${orderingService.id}`}
                className="min-h-[40px] px-5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isEn ? 'Confirm & Reserve' : 'تأكيد وحجز المبلغ'}
              </button>
            </div>
          </form>
        </div>
      )}

      {biddingRequest && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleConfirmBid}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#111111] border border-zinc-200 dark:border-[#2c2c2c] p-5 sm:p-6 space-y-4 my-auto"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-zinc-950 dark:text-white">
                  {isEn ? 'Submit Proposal' : 'تقديم عرض على المشروع'}
                </h3>
                <p className="text-xs text-zinc-500">{biddingRequest.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setBiddingRequest(null)}
                className="p-1 text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  {isEn ? 'Your Price (1–100)' : 'سعرك (1–100 uollar)'}
                </label>
                <input
                  type="number"
                  min={1}
                  max={100}
                  step="0.5"
                  value={bidPrice}
                  onChange={(e) => setBidPrice(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#181818] border border-zinc-300 dark:border-[#303030] text-sm font-mono-num text-zinc-950 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                  {isEn ? 'Days' : 'مدة التنفيذ (أيام)'}
                </label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={bidDays}
                  onChange={(e) => setBidDays(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#181818] border border-zinc-300 dark:border-[#303030] text-sm font-mono-num text-zinc-950 dark:text-white"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                {isEn ? 'Proposal Message' : 'رسالة العرض للعميل'}
              </label>
              <textarea
                rows={3}
                maxLength={500}
                value={bidMessage}
                onChange={(e) => setBidMessage(e.target.value)}
                placeholder={
                  isEn
                    ? 'Why should the client choose you?'
                    : 'اشرح خبرتك وكيف ستنفّذ المشروع...'
                }
                className="w-full p-3 rounded-xl bg-zinc-50 dark:bg-[#181818] border border-zinc-300 dark:border-[#303030] text-sm text-zinc-950 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-sky-700 dark:text-sky-300">
                  {isEn ? 'Telegram' : 'تيليجرام'}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  maxLength={200}
                  value={bidTelegram}
                  onChange={(e) => setBidTelegram(e.target.value)}
                  placeholder="@username / t.me/..."
                  className="w-full min-h-[40px] px-3 rounded-xl bg-zinc-50 dark:bg-[#181818] border border-zinc-300 dark:border-[#303030] text-xs text-zinc-950 dark:text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-emerald-700 dark:text-emerald-300">
                  {isEn ? 'WhatsApp' : 'واتساب'}
                </label>
                <input
                  type="text"
                  dir="ltr"
                  maxLength={200}
                  value={bidWhatsapp}
                  onChange={(e) => setBidWhatsapp(e.target.value)}
                  placeholder="+2010... / wa.me/..."
                  className="w-full min-h-[40px] px-3 rounded-xl bg-zinc-50 dark:bg-[#181818] border border-zinc-300 dark:border-[#303030] text-xs text-zinc-950 dark:text-white"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-amber-700 dark:text-amber-300">
                {isEn
                  ? 'Your Wallet Link (REQUIRED — https://...)'
                  : 'رابط محفظتك (إجباري — https://...)'}
              </label>
              <input
                type="url"
                required
                dir="ltr"
                maxLength={400}
                value={bidWallet}
                onChange={(e) => setBidWallet(e.target.value)}
                placeholder="https://paypal.me/... أو رابط محفظتك"
                className="w-full min-h-[40px] px-3 rounded-xl bg-zinc-50 dark:bg-[#181818] border border-amber-400/60 dark:border-amber-500/40 text-xs text-zinc-950 dark:text-white"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBiddingRequest(null)}
                className="min-h-[40px] px-4 rounded-xl border border-zinc-300 dark:border-[#2c2c2c] text-xs font-bold cursor-pointer"
              >
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              <button
                type="submit"
                disabled={busyId === `bid_${biddingRequest.id}`}
                className="min-h-[40px] px-5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isEn ? 'Send Proposal' : 'إرسال العرض'}
              </button>
            </div>
          </form>
        </div>
      )}

      {deliveringOrder && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleConfirmDeliver}
            className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#111111] border border-zinc-200 dark:border-[#2c2c2c] p-5 sm:p-6 space-y-4 my-auto"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-zinc-950 dark:text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-5 h-5 text-violet-500" />
                  <span>
                    {isEn ? 'Send Watermarked Preview' : 'تسليم معاينة بعلامة مائية'}
                  </span>
                </h3>
                <p className="text-xs text-zinc-500">{deliveringOrder.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setDeliveringOrder(null)}
                className="p-1 text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl bg-violet-500/10 border border-violet-500/30 p-3 text-[11px] text-violet-800 dark:text-violet-200 flex items-start gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {isEn
                  ? 'Anti-scam rule: show a watermarked preview FIRST. Upload an image and we automatically stamp a watermark on it, or share a watermarked preview link. Send the clean final link only after payment!'
                  : 'حماية من النصب والاحتيال: اعرض العمل بعلامة مائية أولاً. عند رفع صورة سنضع عليها علامة مائية تلقائياً، ولا ترسل الرابط النهائي النظيف إلا بعد ما يختار العميل الدفع ويتم التأكيد!'}
              </span>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                {isEn ? 'Delivery Note' : 'ملاحظة المعاينة والتسليم'}
              </label>
              <textarea
                rows={2}
                maxLength={1000}
                value={deliveryNote}
                onChange={(e) => setDeliveryNote(e.target.value)}
                placeholder={
                  isEn
                    ? 'Summarize what you finished...'
                    : 'اشرح ما تم إنجازه واطلب من العميل المراجعة...'
                }
                className="w-full p-3 rounded-xl bg-zinc-50 dark:bg-[#181818] border border-zinc-300 dark:border-[#303030] text-sm text-zinc-950 dark:text-white"
              />
            </div>

            {/* Auto-Watermarked Image Uploader */}
            <div className="space-y-2">
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                {isEn
                  ? 'Preview Image (Auto-Watermarked)'
                  : 'صورة معاينة (تُضاف العلامة المائية تلقائياً)'}
              </label>
              <input
                ref={previewFileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handlePickPreviewImage}
                className="hidden"
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isWatermarking}
                  onClick={() => previewFileInputRef.current?.click()}
                  className="min-h-[40px] px-4 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <ImagePlus className="w-4 h-4" />
                  <span>
                    {isWatermarking
                      ? isEn
                        ? 'Watermarking...'
                        : 'جارٍ وضع العلامة المائية...'
                      : isEn
                      ? 'Upload & Auto-Watermark'
                      : 'رفع صورة مع علامة مائية تلقائية'}
                  </span>
                </button>
                {previewImage && (
                  <button
                    type="button"
                    onClick={() => setPreviewImage('')}
                    className="min-h-[40px] px-3 rounded-xl border border-zinc-300 dark:border-[#2c2c2c] text-xs font-bold cursor-pointer"
                  >
                    {isEn ? 'Remove' : 'إزالة'}
                  </button>
                )}
              </div>
              {previewImage && (
                <div className="rounded-xl overflow-hidden border border-violet-500/40 bg-black">
                  <img
                    src={previewImage}
                    alt={isEn ? 'Watermarked preview' : 'معاينة محمية بعلامة مائية'}
                    className="w-full h-auto max-h-60 object-contain"
                  />
                </div>
              )}
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-zinc-700 dark:text-zinc-300">
                {isEn
                  ? 'Watermarked Video/File Preview Link (optional, https://)'
                  : 'رابط معاينة بعلامة مائية (لفيديو أو ملف، اختياري https://)'}
              </label>
              <input
                type="url"
                dir="ltr"
                maxLength={400}
                value={previewLink}
                onChange={(e) => setPreviewLink(e.target.value)}
                placeholder="https://..."
                className="w-full min-h-[42px] px-3 rounded-xl bg-zinc-50 dark:bg-[#181818] border border-zinc-300 dark:border-[#303030] text-sm text-zinc-950 dark:text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold text-amber-700 dark:text-amber-300">
                {isEn
                  ? 'Your Wallet Link (REQUIRED — https://...)'
                  : 'رابط محفظتك لاستلام الفلوس الحقيقية (إجباري — https://...)'}
              </label>
              <input
                type="url"
                required
                dir="ltr"
                maxLength={400}
                value={deliveryWalletUrl}
                onChange={(e) => setDeliveryWalletUrl(e.target.value)}
                placeholder="https://paypal.me/... أو رابط محفظتك"
                className="w-full min-h-[40px] px-3 rounded-xl bg-zinc-50 dark:bg-[#181818] border border-amber-400/60 dark:border-amber-500/40 text-xs text-zinc-950 dark:text-white"
              />
            </div>

            <label className="flex items-start gap-2.5 text-xs text-zinc-700 dark:text-zinc-200 cursor-pointer">
              <input
                type="checkbox"
                checked={watermarkConfirmed}
                onChange={(e) => setWatermarkConfirmed(e.target.checked)}
                className="mt-0.5 accent-violet-600 w-4 h-4 shrink-0"
              />
              <span>
                {isEn
                  ? 'I confirm this preview contains a watermark to protect my work before payment.'
                  : 'أؤكد أن هذه المعاينة تحتوي على علامة مائية لحماية عملي من النسخ أو الاحتيال قبل الدفع.'}
              </span>
            </label>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeliveringOrder(null)}
                className="min-h-[40px] px-4 rounded-xl border border-zinc-300 dark:border-[#2c2c2c] text-xs font-bold cursor-pointer"
              >
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              <button
                type="submit"
                disabled={busyId === `deliver_${deliveringOrder.id}`}
                className="min-h-[40px] px-5 rounded-xl bg-violet-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isEn ? 'Send Watermarked Preview' : 'إرسال المعاينة المحمية'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Client Approval & Dual Payment Choice Modal */}
      {approvingOrder && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#111111] border border-zinc-200 dark:border-[#2c2c2c] p-5 sm:p-6 space-y-4 my-auto">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-zinc-950 dark:text-white">
                  {isEn ? 'Approve & Choose Payment Method' : 'أعجبك العمل؟ اختر طريقة الدفع'}
                </h3>
                <p className="text-xs text-zinc-500">
                  {approvingOrder.title} · {formatU(approvingOrder.priceUollar)} uollar
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApprovingOrder(null)}
                className="p-1 text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSelectedPayMethod('uollar')}
                className={`text-start p-4 rounded-2xl border-2 transition-all cursor-pointer space-y-2 ${
                  selectedPayMethod === 'uollar'
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-zinc-200 dark:border-[#2a2a2a] bg-zinc-50 dark:bg-[#161616]'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 inline-flex items-center justify-center">
                  <Coins className="w-5 h-5" />
                </div>
                <p className="text-sm font-extrabold text-zinc-950 dark:text-white">
                  {isEn ? 'Pay with uollar' : 'الدفع بـ uollar'}
                </p>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {isEn
                    ? 'Releases your reserved uollar immediately to the freelancer and completes the order.'
                    : 'يُحوَّل مبلغ uollar المحجوز فوراً إلى صاحب المهمة ويكتمل الطلب مباشرة.'}
                </p>
              </button>

              <button
                type="button"
                onClick={() => setSelectedPayMethod('real_money')}
                className={`text-start p-4 rounded-2xl border-2 transition-all cursor-pointer space-y-2 ${
                  selectedPayMethod === 'real_money'
                    ? 'border-amber-500 bg-amber-500/10'
                    : 'border-zinc-200 dark:border-[#2a2a2a] bg-zinc-50 dark:bg-[#161616]'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 inline-flex items-center justify-center">
                  <Banknote className="w-5 h-5" />
                </div>
                <p className="text-sm font-extrabold text-zinc-950 dark:text-white">
                  {isEn ? 'Send Real Money' : 'إرسال فلوس حقيقية'}
                </p>
                <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {isEn
                    ? "Send real cash to the freelancer's wallet link. Once they confirm, your reserved uollar returns to you."
                    : 'حوّل فلوس حقيقية مباشرة إلى رابط محفظة المستقل، وبعد ما يؤكد الاستلام يرجعلك رصيد uollar المحجوز.'}
                </p>
              </button>
            </div>

            {selectedPayMethod === 'real_money' && (
              <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 p-3.5 space-y-3 text-xs">
                <p className="font-bold text-amber-800 dark:text-amber-200">
                  {isEn
                    ? "Send real money to the freelancer's wallet link & coordinate on Telegram/WhatsApp:"
                    : 'حوّل الفلوس الحقيقية إلى رابط محفظة صاحب المهمة وتواصل معه عبر تيليجرام أو واتساب:'}
                </p>
                <ContactBadges
                  telegramUrl={approvingOrder.freelancerTelegramUrl}
                  whatsappUrl={approvingOrder.freelancerWhatsappUrl}
                  walletUrl={approvingOrder.freelancerWalletUrl}
                  isEn={isEn}
                />
                {approvingOrder.freelancerWalletUrl && (
                  <a
                    href={approvingOrder.freelancerWalletUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[42px] px-4 rounded-xl bg-amber-500 hover:bg-amber-600 text-black font-extrabold inline-flex items-center justify-center gap-1.5"
                  >
                    <Wallet className="w-4 h-4" />
                    <span>
                      {isEn
                        ? "Open Freelancer's Wallet Link"
                        : 'فتح رابط محفظة صاحب المهمة للدفع'}
                    </span>
                  </a>
                )}
                <div className="space-y-1">
                  <label className="block text-[11px] font-bold text-zinc-700 dark:text-zinc-300">
                    {isEn
                      ? 'Transfer Reference / Note (optional)'
                      : 'رقم العملية أو ملاحظة التحويل (اختياري)'}
                  </label>
                  <input
                    type="text"
                    maxLength={300}
                    value={paymentProofNote}
                    onChange={(e) => setPaymentProofNote(e.target.value)}
                    placeholder={
                      isEn ? 'e.g. Sent via InstaPay / Ref #1234' : 'مثال: تم التحويل عبر إنستاباي / رقم 1234'
                    }
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white dark:bg-[#141414] border border-zinc-300 dark:border-[#303030] text-xs text-zinc-950 dark:text-white"
                  />
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setApprovingOrder(null)}
                className="min-h-[40px] px-4 rounded-xl border border-zinc-300 dark:border-[#2c2c2c] text-xs font-bold cursor-pointer"
              >
                {isEn ? 'Back' : 'رجوع'}
              </button>
              {selectedPayMethod === 'uollar' && (
                <button
                  type="button"
                  disabled={busyId === approvingOrder.id}
                  onClick={async () => {
                    setBusyId(approvingOrder.id);
                    const err = await onApproveOrderUollar(approvingOrder);
                    if (err) setFormError(err);
                    else {
                      setFormSuccess(
                        isEn
                          ? 'Paid with uollar! Order completed.'
                          : 'تم الدفع بـ uollar وإكمال الطلب بنجاح!'
                      );
                      setApprovingOrder(null);
                    }
                    setBusyId(null);
                  }}
                  className="min-h-[40px] px-5 rounded-xl bg-emerald-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  {isEn
                    ? `Confirm & Pay ${formatU(approvingOrder.priceUollar)} uollar`
                    : `تأكيد الدفع (${formatU(approvingOrder.priceUollar)} uollar)`}
                </button>
              )}
              {selectedPayMethod === 'real_money' && (
                <button
                  type="button"
                  disabled={busyId === approvingOrder.id}
                  onClick={async () => {
                    setBusyId(approvingOrder.id);
                    const err = await onSubmitRealMoneyPayment(
                      approvingOrder,
                      paymentProofNote.trim().slice(0, 300)
                    );
                    if (err) setFormError(err);
                    else {
                      setFormSuccess(
                        isEn
                          ? 'Real-money payment marked! Waiting for freelancer confirmation.'
                          : 'تم إرسال إشعار الدفع الحقيقي! بانتظار تأكيد صاحب المهمة.'
                      );
                      setApprovingOrder(null);
                    }
                    setBusyId(null);
                  }}
                  className="min-h-[40px] px-5 rounded-xl bg-amber-500 hover:bg-amber-600 text-black text-xs font-extrabold cursor-pointer disabled:opacity-50"
                >
                  {isEn ? 'I Sent Real Money' : 'لقد حوّلت الفلوس الحقيقية'}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
