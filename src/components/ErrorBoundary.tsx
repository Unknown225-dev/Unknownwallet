import { Component, ErrorInfo, ReactNode } from 'react';
import { loadUiPrefs } from '../storage';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'Unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('App ErrorBoundary caught error:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      const { language } = loadUiPrefs();
      const isEn = language === 'en';
      let friendlyMessage = isEn
        ? 'An unexpected error occurred while running the wallet. Please reload the page.'
        : 'حدث خطأ غير متوقع أثناء تشغيل المحفظة. يرجى إعادة تحميل الصفحة.';
      if (this.state.errorMessage?.includes('Missing or insufficient permissions')) {
        friendlyMessage = isEn
          ? 'Unable to access cloud wallet data due to account permissions. Please retry or sign in again.'
          : 'تعذر الوصول إلى بيانات المحفظة السحابية بسبب صلاحيات الحساب. يرجى إعادة المحاولة أو تسجيل الدخول مجدداً.';
      }

      return (
        <div
          dir={isEn ? 'ltr' : 'rtl'}
          className="min-h-screen bg-white text-zinc-950 dark:bg-black dark:text-white flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full bg-zinc-50 dark:bg-[#0e0e0e] border border-zinc-200 dark:border-[#262626] rounded-2xl p-6 sm:p-8 space-y-5 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-950/60 border border-red-300 dark:border-red-800/70 text-red-700 dark:text-red-300 flex items-center justify-center mx-auto text-lg font-bold">
              !
            </div>
            <div className="space-y-2">
              <h1 className="text-xl font-bold text-zinc-950 dark:text-white">
                {isEn ? 'Unable to Complete Action' : 'تعذر إكمال العملية'}
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                {friendlyMessage}
              </p>
            </div>
            <button
              type="button"
              onClick={this.handleReload}
              className="w-full min-h-[44px] px-5 rounded-xl bg-zinc-950 text-white dark:bg-white dark:text-black text-sm font-bold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors cursor-pointer"
            >
              {isEn ? 'Reload Wallet' : 'إعادة تحميل المحفظة'}
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
