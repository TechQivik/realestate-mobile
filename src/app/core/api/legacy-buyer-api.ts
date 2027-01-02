import { Injectable } from '@angular/core';
import { ApiError } from './api-error';
import { BuyerApi, PAGE_SIZE } from './buyer-api';
import { Category, EMPTY_FILTER, PropertyDetail, PropertyPage, PropertySummary, RawExtras, SearchFilter, Session, extras, titleOf } from './models';

const LAKH = 100_000;
/** The server never returns more than this many homes, and does not say when it cut the list. */
const SERVER_LIMIT = 50;

const TO_LEGACY: Record<Category, string> = {
  APARTMENT: 'Flat',
  INDEPENDENT_HOUSE: 'House/Villa',
  PLOT: 'Plot',
  COMMERCIAL: 'Commercial',
};

export interface RawProperty extends RawExtras {
  _id: string;
  title: string;
  area: string;
  bhk?: number;
  type?: string;
  listing?: string;
  /** Lakh for a sale, rupees per month for a rental. */
  price: number;
  images?: string[];
  panorama?: string;
}

export function fromLegacy(raw: RawProperty): PropertyDetail {
  const rent = raw.listing === 'Rent';
  const category = (Object.keys(TO_LEGACY) as Category[]).find((key) => TO_LEGACY[key] === raw.type);
  return {
    id: raw._id,
    title: titleOf(raw),
    locality: raw.area,
    category: category ?? null,
    transactionType: rent ? 'RENT' : 'SALE',
    bedrooms: raw.bhk ?? 0,
    priceRupees: rent ? raw.price : Math.round(raw.price * LAKH),
    coverImage: raw.images?.[0] ?? null,
    has360: Boolean(raw.panorama),
    images: raw.images ?? [],
    panorama: raw.panorama || null,
    ...extras(raw),
  };
}

export function toLegacyQuery(filter: SearchFilter): Record<string, string> {
  const rent = filter.transactionType === 'RENT';
  const price = (rupees: number) => String(rent ? rupees : rupees / LAKH);
  const query: Record<string, string> = { listing: rent ? 'Rent' : 'Sale' };
  if (filter.locality.trim()) query['area'] = filter.locality.trim();
  if (filter.categories.length) query['types'] = filter.categories.map((c) => TO_LEGACY[c]).join(',');
  // The server reads 6 as "6 or more", so 5+ is sent as 5,6.
  if (filter.bedrooms.length) query['bhks'] = filter.bedrooms.flatMap((n) => (n === 5 ? [5, 6] : [n])).join(',');
  if (filter.minRupees) query['min'] = price(filter.minRupees);
  if (filter.maxRupees) query['max'] = price(filter.maxRupees);
  return query;
}

/** Today's live routes. Each STAND-IN below goes away when environment.apiMode becomes 'v1'. */
@Injectable()
export class LegacyBuyerApi extends BuyerApi {
  readonly storesSavedHomes = false;

  /** Homes seen so far, used by property(). */
  private readonly known = new Map<string, PropertyDetail>();
  /** The last few searches, by filter. Home and Explore each page through their own. */
  private readonly results = new Map<string, PropertyDetail[]>();

  /** STAND-IN for server paging and sorting: one call, then sorted and split on the phone. */
  async search(filter: SearchFilter, page: number): Promise<PropertyPage> {
    const key = JSON.stringify(filter);
    if (page === 1 || !this.results.has(key)) {
      const found = await this.fetchList(toLegacyQuery(filter));
      const direction = filter.sort === 'PRICE_ASC' ? 1 : filter.sort === 'PRICE_DESC' ? -1 : 0;
      // "Newest" reverses MongoDB ids, which grow with time.
      found.sort((a, b) => (direction ? direction * (a.priceRupees - b.priceRupees) : b.id.localeCompare(a.id)));
      this.results.delete(key);
      this.results.set(key, found);
      if (this.results.size > 6) this.results.delete([...this.results.keys()][0]);
    }
    const results = this.results.get(key)!;
    const end = page * PAGE_SIZE;
    return {
      items: results.slice(end - PAGE_SIZE, end),
      hasMore: results.length > end,
      total: results.length < SERVER_LIMIT ? results.length : null,
    };
  }

  /** STAND-IN for a single-property route: looks through the lists, so it can miss homes past the first 50. */
  async property(id: string): Promise<PropertyDetail> {
    if (!this.known.has(id)) {
      await Promise.all([
        this.fetchList(toLegacyQuery(EMPTY_FILTER)),
        this.fetchList(toLegacyQuery({ ...EMPTY_FILTER, transactionType: 'RENT' })),
      ]);
    }
    const found = this.known.get(id);
    if (!found) throw new ApiError('notFound');
    return found;
  }

  login(email: string, password: string): Promise<Session> {
    return this.signIn('/api/login', email, password);
  }

  register(email: string, password: string): Promise<Session> {
    return this.signIn('/api/register', email, password);
  }

  /** The live server has no sign-out route. Its token stays valid until it expires after 7 days. */
  async logout(): Promise<void> {}

  /** STAND-IN for server-side saved homes: SavedStore keeps them on the phone. */
  async savedHomes(): Promise<PropertySummary[]> { return []; }
  async saveHome(): Promise<void> {}
  async unsaveHome(): Promise<void> {}

  private async signIn(path: string, email: string, password: string): Promise<Session> {
    const data = await this.http.send<{ token: string; email: string }>('POST', path, { body: { email, password } });
    return { accessToken: data.token, refreshToken: null, email: data.email };
  }

  private async fetchList(query: Record<string, string>): Promise<PropertyDetail[]> {
    const rows = await this.http.send<RawProperty[]>('GET', '/api/properties', { query });
    const homes = rows.map(fromLegacy);
    homes.forEach((home) => this.known.set(home.id, home));
    return homes;
  }
}
