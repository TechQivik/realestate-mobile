import { TestBed } from '@angular/core/testing';
import { LocalStore } from '../storage/local-store';
import { MessageKey, en } from './en';
import { I18n } from './i18n';
import { ta } from './ta';

describe('texts', () => {
  it('use the same values in Tamil as in English', () => {
    const values = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const key of Object.keys(en) as MessageKey[]) expect(values(ta[key]), key).toEqual(values(en[key]));
  });

  it('write prices the Indian way in both languages', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: LocalStore, useValue: { get: async () => null, set: async () => undefined } }] });
    const i18n = TestBed.inject(I18n);
    expect([25000, 7_250_000, 12_500_000].map(i18n.rupees)).toEqual(['₹25,000', '₹72.5 lakh', '₹1.25 crore']);
    await i18n.choose('ta');
    expect(i18n.rupees(12_500_000)).toBe('₹1.25 கோடி');
  });
});
