import { useEffect, useState } from 'react';
import { Download, WifiOff, X } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const DISMISS_KEY = 'bettersiquijor.pwaDismissed';

export default function OfflineBanner() {
  const { copy } = useLanguage();
  const [isOnline, setIsOnline] = useState(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return window.sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setInstallPrompt(null);

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  async function handleInstall() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') {
      setInstallPrompt(null);
    }
  }

  function handleDismiss() {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      // Ignore storage errors.
    }
  }

  return (
    <>
      {!isOnline && (
        <div
          role="status"
          className="no-print bg-warning-100 border-b border-warning-400 text-warning-900 text-xs sm:text-sm py-2 px-4"
        >
          <div className="container mx-auto flex items-center justify-center gap-2 text-center">
            <WifiOff className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>
              {copy(
                'You are offline. Cached emergency hotlines, barangays, and ferry schedules remain available.',
                'Offline ka karon. Magamit gihapon ang na-save nga mga hotline, barangay, ug iskedyul sa barko.'
              )}
            </span>
          </div>
        </div>
      )}
      {isOnline && installPrompt && !dismissed && (
        <div className="no-print bg-primary-50 border-b border-primary-200 text-primary-900 text-xs sm:text-sm py-2 px-4">
          <div className="container mx-auto flex flex-wrap items-center justify-center gap-3">
            <span>
              {copy(
                'Save BetterSiquijor on your phone for offline access during brownouts or weak signal.',
                'I-save ang BetterSiquijor sa imong telepono aron magamit bisan walay signal o brownout.'
              )}
            </span>
            <button
              type="button"
              onClick={() => void handleInstall()}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary-600 px-3 py-1 text-xs font-semibold text-white hover:bg-primary-700"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              {copy('Install app', 'I-install ang app')}
            </button>
            <button
              type="button"
              onClick={handleDismiss}
              aria-label={copy('Dismiss install prompt', 'Isira ang pahibalo')}
              className="p-1 text-primary-700 hover:text-primary-900"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
