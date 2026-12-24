// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

vi.mock('@/features/booking/useSeasons', () => ({
  seasonFor: () => undefined,
  seasonLocked: () => false,
}));

import { DateStrip } from '@/components/booking/DateStrip';
import i18n from '@/i18n';

const D1 = new Date(2026, 10, 26); // 2026-11-26
const D2 = new Date(2026, 10, 27);
const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const FULL_KEY = key(D1);

function renderStrip(waitlistEnabled: boolean | undefined, onSelect = vi.fn()) {
  const utils = render(
    <DateStrip
      dates={[D1, D2]}
      selectedDate={null}
      closedDays={new Set()}
      fullyBookedDays={new Set([FULL_KEY])}
      waitlistEnabled={waitlistEnabled}
      onSelect={onSelect}
    />,
  );
  return { ...utils, onSelect };
}

describe('DateStrip full-day waitlist', () => {
  afterEach(() => cleanup());
  beforeEach(async () => {
    await i18n.changeLanguage('ar');
  });

  it('waitlist on: full day stays selectable and shows مكتمل with waitlist invite', () => {
    const { onSelect } = renderStrip(true);
    const btn = screen.getAllByText('مكتمل').map((e) => e.closest('button')).find(Boolean)!;
    expect(btn.disabled).toBe(false);
    fireEvent.click(btn);
    expect(onSelect).toHaveBeenCalledWith(FULL_KEY);
  });

  it('waitlist off: full day shows مكتمل and stays tappable', () => {
    const { onSelect } = renderStrip(undefined);
    const btn = screen.getAllByText('مكتمل').map((e) => e.closest('button')).find(Boolean)!;
    expect(btn.disabled).toBe(false);
    fireEvent.click(btn);
    expect(onSelect).toHaveBeenCalled();
  });

  it('waitlist off=false: full day stays tappable', () => {
    const { onSelect } = renderStrip(false);
    const btn = screen.getAllByText('مكتمل').map((e) => e.closest('button')).find(Boolean)!;
    expect(btn.disabled).toBe(false);
    fireEvent.click(btn);
    expect(onSelect).toHaveBeenCalled();
  });
});

// 2026-11-26 = خميس (getDay()=4)، 2026-11-27 = جمعة
const D1_KEY = key(D1);
const D2_KEY = key(D2);

function renderDayOffStrip(closedDays: Set<number>, openDays?: Set<string>) {
  render(
    <DateStrip
      dates={[D1, D2]}
      selectedDate={null}
      closedDays={closedDays}
      fullyBookedDays={new Set()}
      openDays={openDays}
      onSelect={vi.fn()}
    />,
  );
  const btn = (k: string) => document.querySelector(`[data-day="${k}"]`) as HTMLButtonElement;
  return { btn };
}

describe('DateStrip يوم الإجازة اللي اتفتح بمواعيد', () => {
  afterEach(() => cleanup());
  beforeEach(async () => {
    await i18n.changeLanguage('ar');
  });

  it('إجازة أسبوعية من غير مواعيد: بتظهر «غير متاح» من غير إطار دهبي', () => {
    const { btn } = renderDayOffStrip(new Set([4]));
    const b = btn(D1_KEY);
    expect(b.textContent).toContain('غير متاح');
    expect(b.className).not.toContain('border-2');
  });

  it('نفس اليوم لما يكون فيه مواعيد فعلية (openDays): مابيتعرضش «غير متاح» وبياخد الإطار الدهبي', () => {
    const { btn } = renderDayOffStrip(new Set([4]), new Set([D1_KEY]));
    const b = btn(D1_KEY);
    expect(b.textContent).not.toContain('غير متاح');
    expect(b.className).toContain('border-2');
    expect(b.disabled).toBe(false);
  });

  it('باقي الأيام المقفولة أسبوعياً لسه «غير متاح» حتى لو يوم تاني اتفتح', () => {
    const { btn } = renderDayOffStrip(new Set([4, 5]), new Set([D1_KEY]));
    expect(btn(D1_KEY).textContent).not.toContain('غير متاح');
    expect(btn(D2_KEY).textContent).toContain('غير متاح');
  });
});

describe('DateStrip يوم مقفول أسبوعياً مواعيده خلصت', () => {
  afterEach(() => cleanup());
  beforeEach(async () => {
    await i18n.changeLanguage('ar');
  });

  it('بيبان «غير متاح» مش «مكتمل»', () => {
    render(
      <DateStrip
        dates={[D1]}
        selectedDate={null}
        closedDays={new Set([4])}
        fullyBookedDays={new Set([D1_KEY])}
        waitlistEnabled
        onSelect={vi.fn()}
      />,
    );
    const b = document.querySelector(`[data-day="${D1_KEY}"]`) as HTMLButtonElement;
    expect(b.textContent).toContain('غير متاح');
    expect(b.textContent).not.toContain('مكتمل');
    expect(b.className).not.toContain('border-2');
  });
});

// حالة الأيام من الداتابيز (get_day_statuses): الشكل بيتبع الحالة بالظبط من غير تخمين
describe('DateStrip with server statuses', () => {
  afterEach(() => cleanup());
  beforeEach(async () => {
    await i18n.changeLanguage('ar');
  });
  const strip = (statuses: Map<string, import('@/features/booking/useDayStatuses').DayStatus>, pending?: Set<string>) => {
    render(
      <DateStrip dates={[D1, D2]} selectedDate={null} closedDays={new Set()} fullyBookedDays={new Set()} statuses={statuses} pendingDays={pending} onSelect={vi.fn()} />,
    );
    return (k: string) => document.querySelector(`[data-day="${k}"]`) as HTMLButtonElement;
  };

  it('full day reads مكتمل, absent owner reads غير متاح and is not selectable', () => {
    const btn = strip(new Map([[D1_KEY, { status: 'full', slots: 0 }], [D2_KEY, { status: 'off', slots: 0 }]]));
    expect(btn(D1_KEY).textContent).toContain('مكتمل');
    expect(btn(D2_KEY).textContent).toContain('غير متاح');
    expect(btn(D2_KEY).disabled).toBe(true);
  });

  it('hospital day stays tappable with its label; full hospital window reads مكتمل', () => {
    const btn = strip(new Map([[D1_KEY, { status: 'off', slots: 0, roster: true }], [D2_KEY, { status: 'full', slots: 0, roster: true }]]));
    expect(btn(D1_KEY).disabled).toBe(false);
    expect(btn(D1_KEY).textContent).toContain('غير متاح');
    expect(btn(D2_KEY).textContent).toContain('مكتمل');
  });

  it('today after hours reads خلص, not مكتمل', () => {
    const btn = strip(new Map([[D1_KEY, { status: 'ended', slots: 0 }], [D2_KEY, { status: 'open', slots: 5 }]]));
    expect(btn(D1_KEY).textContent).toContain('خلص');
    expect(btn(D1_KEY).textContent).not.toContain('مكتمل');
    expect(btn(D2_KEY).className).toContain('border-gold');
  });

  it('a day still loading is never drawn as available', () => {
    render(<DateStrip dates={[D1]} selectedDate={null} closedDays={new Set()} fullyBookedDays={new Set()} pendingDays={new Set([D1_KEY])} onSelect={vi.fn()} />);
    const b = document.querySelector(`[data-day="${D1_KEY}"]`) as HTMLButtonElement;
    expect(b.className).not.toContain('border-2 border-gold');
    expect(b.className).toContain('animate-pulse');
  });
});

describe('DateStrip شبكة من غير سحب', () => {
  afterEach(() => cleanup());
  beforeEach(async () => {
    await i18n.changeLanguage('ar');
  });

  it('بتعرض ١٠ أيام بس في شبكة، والشهر على أول يوم في الشهر الجديد بس', () => {
    const days = Array.from({ length: 14 }, (_, i) => new Date(2026, 11, 25 + i)); // 25 ديسمبر → 7 يناير
    const { container } = render(<DateStrip dates={days} selectedDate={null} closedDays={new Set()} onSelect={vi.fn()} />);
    const list = screen.getByRole('listbox');
    expect(list.className).toContain('grid');
    expect(list.className).not.toContain('overflow-x-auto');
    expect(container.querySelectorAll('[data-day]').length).toBe(10);
    const jan1 = container.querySelector('[data-day="2027-01-01"]')!;
    expect(jan1.textContent).toContain('يناير');
    const dec26 = container.querySelector('[data-day="2026-12-26"]')!;
    expect(dec26.textContent).not.toContain('ديسمبر');
    fireEvent.click(screen.getByText('أيام تانية'));
    expect(container.querySelectorAll('[data-day]').length).toBe(14);
  });

  it('يوم الإجازة الأسبوعية مش بيتداس وبيبان في الشرح', () => {
    const mon = new Date(2026, 11, 28); // الاثنين
    const tue = new Date(2026, 11, 29);
    const { container } = render(<DateStrip dates={[mon, tue]} selectedDate={null} closedDays={new Set([1])} onSelect={vi.fn()} />);
    const b = container.querySelector<HTMLButtonElement>('[data-day="2026-12-28"]')!;
    expect(b.disabled).toBe(true);
    expect(b.dataset.kind).toBe('closed');
    expect(screen.getByText('إجازة')).toBeTruthy();
  });
});
