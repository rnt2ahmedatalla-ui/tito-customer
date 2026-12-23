import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (k: string) => k, i18n: { language: 'ar' } }) }));
vi.mock('@/components/ui/Sheet', () => ({ Sheet: ({ children }: { children: unknown }) => <div>{children as never}</div> }));
vi.mock('@/features/profile/useProfile', () => ({ useUpdateProfile: () => ({ mutateAsync: async (a: unknown) => { saved(a); }, isPending: false }) }));
vi.mock('@/features/profile/WhatsAppField', () => ({ useWhatsAppPhone: () => ({ same: true, setSame: () => undefined, wa: '', setWa: () => undefined, error: undefined, validate: () => true, save: async () => undefined }), WhatsAppFields: () => <div /> }));

const saved = vi.hoisted(() => vi.fn());
import { ProfileModal } from './ProfileModal';

const show = (initialName: string, initialPhone: string) =>
  render(<ProfileModal open onClose={() => undefined} onComplete={() => undefined} initialName={initialName} initialPhone={initialPhone} />);

beforeEach(() => { cleanup(); saved.mockReset(); });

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

describe('«نناديك بإيه؟» for a name that is not a name', () => {
  const ask = () => { const done = vi.fn(); render(<ProfileModal open askName onClose={() => undefined} onComplete={done} initialName="فلسطين" initialPhone="01000000000" />); return done; };
  it('asks with an empty box and continues with the typed name', async () => {
    const done = ask();
    const box = screen.getByRole('textbox') as HTMLInputElement;
    expect(box.value).toBe('');
    fireEvent.change(box, { target: { value: 'أحمد سامي' } });
    fireEvent.click(screen.getByText('profile.save'));
    await waitFor(() => expect(done).toHaveBeenCalled());
    expect(saved).toHaveBeenCalledWith({ fullName: 'أحمد سامي', phone: '01000000000' });
  });
  it('one tap keeps it when it really is the name', async () => {
    const done = ask();
    fireEvent.click(screen.getByText('«فلسطين» ده اسمي فعلاً'));
    await waitFor(() => expect(done).toHaveBeenCalled());
    expect(saved).toHaveBeenCalledWith({ fullName: 'فلسطين', phone: '01000000000' });
  });
  it('questions another odd name once, then accepts it', async () => {
    const done = ask();
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'LeloO' } });
    fireEvent.click(screen.getByText('profile.save'));
    expect(await screen.findByRole('status')).toBeTruthy();
    expect(saved).not.toHaveBeenCalled();
    fireEvent.click(screen.getByText('أيوه، احفظه كده'));
    await waitFor(() => expect(done).toHaveBeenCalled());
  });
});
