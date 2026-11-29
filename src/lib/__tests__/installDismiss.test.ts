import { beforeEach, describe, expect, it } from 'vitest';
import { dismissInstall, installDismissed } from '../installDismiss';

describe('install dismissal', () => {
  beforeEach(() => window.localStorage.clear());
  it('is not dismissed by default', () => expect(installDismissed()).toBe(false));
  it('hides for 7 days then shows again', () => {
    const t0 = 1_000_000_000_000;
    dismissInstall(t0);
    expect(installDismissed(t0 + 6 * 86400000)).toBe(true);
    expect(installDismissed(t0 + 7 * 86400000 + 1)).toBe(false);
  });
  it('the old permanent flag no longer hides it forever', () => {
    window.localStorage.setItem('tito.installBanner.dismissed', '1');
    expect(installDismissed()).toBe(false);
  });
});
