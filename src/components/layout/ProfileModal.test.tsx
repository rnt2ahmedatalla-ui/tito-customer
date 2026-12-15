import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (k: string) => k, i18n: { language: 'ar' } }) }));
vi.mock('@/components/ui/Sheet', () => ({ Sheet: ({ children }: { children: unknown }) => <div>{children as never}</div> }));
vi.mock('@/features/profile/useProfile', () => ({ useUpdateProfile: () => ({ mutateAsync: async () => undefined, isPending: false }) }));
vi.mock('@/features/profile/WhatsAppField', () => ({ useWhatsAppPhone: () => ({ same: true, setSame: () => undefined, wa: '', setWa: () => undefined, error: undefined, validate: () => true, save: async () => undefined }), WhatsAppFields: () => <div /> }));

import { ProfileModal } from './ProfileModal';

const show = (initialName: string, initialPhone: string) =>
  render(<ProfileModal open onClose={() => undefined} onComplete={() => undefined} initialName={initialName} initialPhone={initialPhone} />);

beforeEach(() => cleanup());

describe('profile sheet asks only for what is missing', () => {
  it('both present: no inputs, two edit buttons', () => {
    show('Ahmed Atalla', '01000000000');
    expect(screen.queryAllByRole('textbox').length).toBe(0);
    expect(screen.getAllByText('تعديل').length).toBe(2);
    expect(screen.getByText('Ahmed Atalla')).toBeTruthy();
    expect(screen.getByText('01000000000')).toBeTruthy();
  });

  it('name present, phone missing: one input only', () => {
    show('Ahmed Atalla', '');
    expect(screen.getAllByRole('textbox').length).toBe(1);
    expect(screen.getByText('Ahmed Atalla')).toBeTruthy();
  });

  it('both missing: two inputs', () => {
    show('', '');
    expect(screen.getAllByRole('textbox').length).toBe(2);
    expect(screen.queryAllByText('تعديل').length).toBe(0);
  });
});
