import { Injectable, inject, signal } from '@angular/core';
import { PropertySummary } from '../api/models';
import { LocalStore } from '../storage/local-store';
import { MessageKey, en } from './en';
import { ta } from './ta';

export type Language = 'en' | 'ta';
const KEY = 'language';
const MESSAGES: Record<Language, Record<MessageKey, string>> = { en, ta };
const LAKH = 100_000;
const CRORE = 10_000_000;

/** Texts, prices and dates in the chosen language. Templates call t(), which follows the language signal. */
@Injectable({ providedIn: 'root' })
export class I18n {
  private readonly local = inject(LocalStore);
  private readonly current = signal<Language>('en');
  readonly language = this.current.asReadonly();

  /** False on the first start, when no language has been chosen yet. */
  async restore(): Promise<boolean> {
    const stored = await this.local.get<Language>(KEY);
    const known = stored === 'en' || stored === 'ta';
    this.apply(known ? stored : globalThis.navigator?.language?.startsWith('ta') ? 'ta' : 'en');
    return known;
  }

  async choose(language: Language): Promise<void> {
    this.apply(language);
    await this.local.set(KEY, language);
  }

  readonly t = (key: MessageKey, values: Record<string, string | number> = {}): string =>
    MESSAGES[this.current()][key].replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ''));

  readonly rupees = (amount: number): string => {
    if (amount < LAKH) return `₹${this.number(amount)}`;
    return amount >= CRORE
      ? this.t('price.crore', { amount: this.number(amount / CRORE) })
      : this.t('price.lakh', { amount: this.number(amount / LAKH) });
  };

  readonly price = (home: PropertySummary): string =>
    home.transactionType === 'RENT'
      ? this.t('price.month', { amount: this.number(home.priceRupees) })
      : this.rupees(home.priceRupees);

  /** For example "2 BHK · Flat · Velachery". */
  readonly facts = (home: PropertySummary): string =>
    [
      home.bedrooms ? this.t('home.bedrooms', { count: home.bedrooms }) : '',
      home.category ? this.t(`category.${home.category}`) : '',
    ].filter(Boolean).join(' · ');

  /** For example "1,200 sq.ft · Ready to move". Empty when nothing is stated. */
  readonly more = (home: PropertySummary): string =>
    [
      home.areaSqft ? `${this.number(home.areaSqft)} ${this.t('home.area')}` : '',
      home.possession ? this.t(home.possession === 'READY' ? 'home.ready' : 'home.building') : '',
    ].filter(Boolean).join(' · ');

  readonly count = (value: number): string => this.number(value);

  readonly date = (value: Date): string => this.format(value, { day: 'numeric', month: 'short', year: 'numeric' });
  readonly dateTime = (value: Date): string =>
    this.format(value, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });

  private number(value: number): string {
    return new Intl.NumberFormat(this.locale, { maximumFractionDigits: 2 }).format(value);
  }
  private format(value: Date, options: Intl.DateTimeFormatOptions): string {
    return new Intl.DateTimeFormat(this.locale, options).format(value);
  }
  private get locale(): string {
    return this.current() === 'ta' ? 'ta-IN' : 'en-IN';
  }
  private apply(language: Language): void {
    this.current.set(language);
    document.documentElement.lang = language;
  }
}
