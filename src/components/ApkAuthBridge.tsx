import { useEffect, useState } from 'react';
import { ArrowUpRight, CheckCircle2 } from 'lucide-react';
import {
  APK_AUTH_CALLBACK_PREFIX,
  consumeBridgeRedirectIdToken,
  signInWithGoogleForBridge,
} from '../firebase';
import { AppLanguage } from '../types';
import { BrandMark } from './BrandMark';

export function ApkAuthBridge({ lang }: { lang: AppLanguage }) {
  const searchParams =
    typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const queryLang = searchParams?.get('lang');
  const resolvedLang: AppLanguage =
    queryLang === 'en' || queryLang === 'ar' ? queryLang : lang;
  const callbackPort = searchParams?.get('callbackPort') || '';
  const isEn = resolvedLang === 'en';
  const [loading, setLoading] = useState(false);
  const [callbackUrl, setCallbackUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const forwardTokenToApk = (idToken: string) => {
    if (callbackPort && /^\d+$/.test(callbackPort)) {
      void fetch(
        `http://localhost:${callbackPort}/callback?idToken=${encodeURIComponent(idToken)}`
      ).catch(() => undefined);
    }
    const url = `${APK_AUTH_CALLBACK_PREFIX}#idToken=${encodeURIComponent(idToken)}`;
    setCallbackUrl(url);
    window.location.href = url;
  };

  useEffect(() => {
    let active = true;
    void consumeBridgeRedirectIdToken().then((idToken) => {
      if (!active || !idToken) return;
      forwardTokenToApk(idToken);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleContinueGoogle = async () => {
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      const res = await signInWithGoogleForBridge();
      if (res.redirected) return;
      if (!res.idToken) {
        setError(
          isEn
            ? 'Could not obtain a Google sign-in token. Please try again.'
            : 'تعذر استلام رمز تسجيل الدخول من جوجل. حاول مرة أخرى.'
        );
        return;
      }
      forwardTokenToApk(res.idToken);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        setError(isEn ? 'Google sign-in was cancelled.' : 'تم إلغاء تسجيل الدخول.');
      } else {
        setError(
          isEn
            ? 'Could not complete Google sign-in. Please try again.'
            : 'تعذر إتمام تسجيل الدخول بحساب جوجل. حاول مرة أخرى.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white text-zinc-950 dark:bg-black dark:text-white flex items-center justify-center p-5 bg-dotted-grid">
      <div className="w-full max-w-md bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#262626] rounded-2xl p-6 sm:p-8 space-y-6 text-center">
        <div className="flex justify-center">
          <BrandMark size="lg" />
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-extrabold text-zinc-950 dark:text-white">
            {isEn ? 'Sign in to unknown App' : 'تسجيل الدخول إلى تطبيق unknown'}
          </h1>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
            {isEn
              ? 'Verify your Google account here and you will be returned straight back into the Android app.'
              : 'أكمل اختيار حساب جوجل هنا ليتم إعادتك تلقائياً إلى تطبيق الأندرويد.'}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-300 dark:border-red-800/70 text-red-700 dark:text-red-300 text-xs font-semibold"
          >
            {error}
          </div>
        )}

        {callbackUrl ? (
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {isEn
                  ? 'Signed in! Returning to unknown...'
                  : 'تم تسجيل الدخول بنجاح! جاري الرجوع للتطبيق...'}
              </span>
            </div>

            <a
              href={callbackUrl}
              className="w-full min-h-[48px] px-5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-bold text-sm hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors flex items-center justify-center gap-2"
            >
              <span>{isEn ? 'Open unknown App' : 'العودة إلى تطبيق unknown'}</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleContinueGoogle}
            disabled={loading}
            className="w-full min-h-[48px] px-5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black font-bold text-sm hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-60 transition-colors flex items-center justify-center gap-3 cursor-pointer"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M12 5.04c1.64 0 3.11.56 4.27 1.66l3.2-3.2C17.53 1.71 14.99.6 12 .6 7.36.6 3.35 3.26 1.4 7.13l3.73 2.9C6.02 7.38 8.76 5.04 12 5.04z"
              />
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47c-.29 1.48-1.14 2.74-2.4 3.59l3.71 2.88c2.17-2 3.71-4.94 3.71-8.71z"
              />
              <path
                fill="#FBBC05"
                d="M5.13 14.03a7.17 7.17 0 0 1-.38-2.03c0-.71.13-1.39.38-2.03L1.4 7.07A11.39 11.39 0 0 0 .2 12c0 1.84.44 3.58 1.2 4.93l3.73-2.9z"
              />
              <path
                fill="#34A853"
                d="M12 23.4c3.24 0 5.96-1.07 7.95-2.91l-3.71-2.88c-1.08.72-2.45 1.15-4.24 1.15-3.24 0-5.98-2.19-6.96-5.13l-3.73 2.9C3.35 20.74 7.36 23.4 12 23.4z"
              />
            </svg>
            <span>
              {loading
                ? isEn
                  ? 'Signing in...'
                  : 'جاري تسجيل الدخول...'
                : isEn
                ? 'Continue with Google'
                : 'متابعة بحساب جوجل'}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
