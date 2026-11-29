/** The install prompts stay hidden for 7 days after the customer dismisses them. */
export const INSTALL_DISMISS_KEY = 'tito.installBanner.dismissed';
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function installDismissed(now = Date.now()): boolean {
  try {
    const v = window.localStorage.getItem(INSTALL_DISMISS_KEY);
    if (!v) return false;
    // the old permanent flag was '1': treat it as dismissed a week ago so it expires normally
    const at = v === '1' ? 0 : Number(v);
    return Number.isFinite(at) && at > 0 && now - at < WEEK_MS;
  } catch { return false; }
}

export function dismissInstall(now = Date.now()): void {
  try { window.localStorage.setItem(INSTALL_DISMISS_KEY, String(now)); } catch { /* ignore */ }
}
