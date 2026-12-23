import { describe, expect, it } from 'vitest';
import { oddName, shouldAskName } from '../nameCheck';

describe('oddName', () => {
  it('leaves ordinary names alone, in any spelling', () => {
    for (const n of ['أحمد محمد', 'Mo7amed 7amed', 'A7med', '3omar Khaled', 'د. أحمد عبد الله', 'عبدالرحمن', 'أم محمد', 'Ahmed EL yamany', 'Ahmed The Joker', 'Môhâměď Şõbhy', '𝑀𝑜ℎ𝑎𝑚𝑒𝑑', 'Tasneem Fawzy', 'مينا جرجس', 'خلود حسين', 'Aouf Ha']) expect([n, oddName(n)]).toEqual([n, false]);
  });
  it('notices what is not a person’s name', () => {
    for (const n of ['فلسطين', 'العمل', 'Earn', 'LeloO', 'Ze Zo', 'You Nis', 'Samy.💫', 'hassan 61998', 'Dana kids Dana kids', 'user', '', '٧', 'Ahmeeeed']) expect([n, oddName(n)]).toEqual([n, true]);
  });
  it('never asks twice once the customer confirmed it', () => {
    expect(shouldAskName({ full_name: 'فلسطين' })).toBe(true);
    expect(shouldAskName({ full_name: 'فلسطين', name_confirmed: 'فلسطين' })).toBe(false);
    expect(shouldAskName({ full_name: '' })).toBe(false);
    expect(shouldAskName(null)).toBe(false);
  });
});
