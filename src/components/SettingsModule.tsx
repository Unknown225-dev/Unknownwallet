import React, { useState } from 'react';
import {
  Check,
  Download,
  KeyRound,
  SlidersHorizontal,
  Trash2,
  User,
} from 'lucide-react';
import { DEFAULT_PREFERENCES, formatTimestampArabic } from '../storage';
import { UserAccount, UserPreferences } from '../types';

interface SettingsModuleProps {
  user: UserAccount;
  onUpdateProfile: (name: string) => void;
  onUpdatePassword: (currentPassword: string, newPassword: string) => string | null;
  onUpdatePreferences: (prefs: UserPreferences) => void;
  onExportData: () => void;
  onClearHistory: () => void;
  onDeleteAccount: () => void;
}

export function SettingsModule({
  user,
  onUpdateProfile,
  onUpdatePassword,
  onUpdatePreferences,
  onExportData,
  onClearHistory,
  onDeleteAccount,
}: SettingsModuleProps) {
  const prefs: UserPreferences = { ...DEFAULT_PREFERENCES, ...user.preferences };

  const [nameInput, setNameInput] = useState(user.name);
  const [nameSaved, setNameSaved] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSaved, setPasswordSaved] = useState(false);

  const [confirmClearHistory, setConfirmClearHistory] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    onUpdateProfile(nameInput.trim());
    setNameSaved(true);
    window.setTimeout(() => setNameSaved(false), 2000);
  };

  const handleSavePassword = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSaved(false);
    const err = onUpdatePassword(currentPassword, newPassword);
    if (err) {
      setPasswordError(err);
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setPasswordSaved(true);
    window.setTimeout(() => setPasswordSaved(false), 2500);
  };

  const togglePref = (key: keyof UserPreferences) => {
    onUpdatePreferences({
      ...prefs,
      [key]: !prefs[key],
    });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Profile & Password Column */}
        <div className="lg:col-span-6 space-y-6">
          {/* Profile Settings */}
          <section className="bg-[#0e0e0e] border border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <User className="w-5 h-5 text-white" />
              <div>
                <h2 className="text-lg font-bold text-white">إعدادات الحساب</h2>
                <p className="text-xs text-zinc-400">
                  <span dir="ltr" className="font-mono-num">
                    @{user.username}
                  </span>{' '}
                  · مسجل منذ {formatTimestampArabic(user.createdAt)}
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveName} className="space-y-3">
              <div className="space-y-1.5">
                <label htmlFor="settings-name" className="block text-xs font-semibold text-zinc-300">
                  الاسم المعروض
                </label>
                <input
                  id="settings-name"
                  type="text"
                  required
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#141414] border border-[#2a2a2a] text-white text-sm focus:outline-none focus:border-white"
                />
              </div>

              <button
                type="submit"
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-white text-black text-xs sm:text-sm font-bold hover:bg-zinc-200 transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                {nameSaved && <Check className="w-4 h-4" />}
                <span>{nameSaved ? 'تم حفظ الاسم' : 'حفظ الاسم'}</span>
              </button>
            </form>
          </section>

          {/* Security / Password Settings */}
          <section className="bg-[#0e0e0e] border border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <KeyRound className="w-5 h-5 text-white" />
              <div>
                <h2 className="text-lg font-bold text-white">تغيير كلمة المرور</h2>
                <p className="text-xs text-zinc-400">حدّث كلمة مرور حسابك المحلي</p>
              </div>
            </div>

            <form onSubmit={handleSavePassword} className="space-y-3">
              <div className="space-y-1.5">
                <label htmlFor="settings-cur-pw" className="block text-xs font-semibold text-zinc-300">
                  كلمة المرور الحالية
                </label>
                <input
                  id="settings-cur-pw"
                  type="password"
                  required
                  dir="ltr"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#141414] border border-[#2a2a2a] text-white text-sm text-left focus:outline-none focus:border-white"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="settings-new-pw" className="block text-xs font-semibold text-zinc-300">
                  كلمة المرور الجديدة
                </label>
                <input
                  id="settings-new-pw"
                  type="password"
                  required
                  dir="ltr"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#141414] border border-[#2a2a2a] text-white text-sm text-left focus:outline-none focus:border-white"
                />
              </div>

              {passwordError && (
                <p className="text-xs font-semibold text-red-400" role="alert">
                  {passwordError}
                </p>
              )}

              <button
                type="submit"
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1a1a1a] border border-[#323232] hover:border-white text-white text-xs sm:text-sm font-bold transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                {passwordSaved && <Check className="w-4 h-4 text-emerald-400" />}
                <span>{passwordSaved ? 'تم تحديث كلمة المرور' : 'تحديث كلمة المرور'}</span>
              </button>
            </form>
          </section>
        </div>

        {/* Preferences & Data Management Column */}
        <div className="lg:col-span-6 space-y-6">
          {/* Preferences */}
          <section className="bg-[#0e0e0e] border border-[#242424] rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-center gap-2.5">
              <SlidersHorizontal className="w-5 h-5 text-white" />
              <div>
                <h2 className="text-lg font-bold text-white">تفضيلات الواجهة والتجربة</h2>
                <p className="text-xs text-zinc-400">تخصيص الصوت، العملة، وشريط حالة الرصيد</p>
              </div>
            </div>

            <div className="divide-y divide-[#1f1f1f] border border-[#222222] rounded-xl bg-[#121212] overflow-hidden">
              <PreferenceRow
                title="المؤثرات الصوتية"
                description="صوت خفيف عند التسبيح، واستلام المكافآت، أو تطبيق الخصم"
                enabled={prefs.soundEnabled}
                onToggle={() => togglePref('soundEnabled')}
              />
              <PreferenceRow
                title="الدوران التلقائي لعملة U"
                description="استمرار دوران العملة ثلاثية الأبعاد تلقائياً في المحفظة"
                enabled={prefs.coinAutoSpin}
                onToggle={() => togglePref('coinAutoSpin')}
              />
              <PreferenceRow
                title="شريط حالة الرصيد"
                description="إظهار مستويات الرصيد (الحمدلله، ما شاء الله، بلاش حسد بقى)"
                enabled={prefs.showStatusBar}
                onToggle={() => togglePref('showStatusBar')}
              />
            </div>
          </section>

          {/* Data & Danger Zone */}
          <section className="bg-[#0e0e0e] border border-[#242424] rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-white">البيانات والنسخ الاحتياطي</h2>
              <p className="text-xs text-zinc-400">
                تصدير نسخة احتياطية من محفظتك أو إدارة بيانات حسابك
              </p>
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={onExportData}
                className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#161616] border border-[#2d2d2d] hover:border-white/60 text-white text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>تصدير بيانات المحفظة (JSON)</span>
              </button>

              {/* Clear Transaction History */}
              {!confirmClearHistory ? (
                <button
                  type="button"
                  onClick={() => setConfirmClearHistory(true)}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#161616] border border-[#2d2d2d] hover:border-zinc-500 text-zinc-300 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                >
                  مسح سجل المعاملات فقط
                </button>
              ) : (
                <div className="p-3.5 rounded-xl bg-[#181818] border border-[#333333] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-zinc-300 font-semibold">
                    هل أنت متأكد من مسح السجل؟
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onClearHistory();
                        setConfirmClearHistory(false);
                      }}
                      className="min-h-[38px] px-3 rounded-lg bg-white text-black text-xs font-bold cursor-pointer"
                    >
                      تأكيد المسح
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearHistory(false)}
                      className="min-h-[38px] px-3 rounded-lg bg-[#242424] text-zinc-300 text-xs font-semibold cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}

              {/* Delete Account */}
              {!confirmDeleteAccount ? (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAccount(true)}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-[#1a1111] border border-red-900/60 hover:border-red-500 text-red-300 text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>حذف الحساب نهائياً</span>
                </button>
              ) : (
                <div className="p-3.5 rounded-xl bg-[#1b1111] border border-red-700/70 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-red-200 font-semibold">
                    سيتم حذف الحساب ورصيده من هذا الجهاز نهائياً
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteAccount();
                        setConfirmDeleteAccount(false);
                      }}
                      className="min-h-[38px] px-3 rounded-lg bg-red-600 text-white text-xs font-bold cursor-pointer"
                    >
                      حذف نهائي
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteAccount(false)}
                      className="min-h-[38px] px-3 rounded-lg bg-[#262626] text-zinc-300 text-xs font-semibold cursor-pointer"
                    >
                      إلغاء
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

function PreferenceRow({
  title,
  description,
  enabled,
  onToggle,
}: {
  title: string;
  description: string;
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="p-4 flex items-center justify-between gap-4">
      <div className="space-y-0.5 min-w-0">
        <p className="text-sm font-bold text-white">{title}</p>
        <p className="text-xs text-zinc-400">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={enabled}
        onClick={onToggle}
        className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 cursor-pointer flex items-center ${
          enabled ? 'bg-white justify-end' : 'bg-[#2a2a2a] justify-start'
        }`}
      >
        <span
          className={`w-5 h-5 rounded-full transition-colors ${
            enabled ? 'bg-black' : 'bg-zinc-500'
          }`}
        />
      </button>
    </div>
  );
}
