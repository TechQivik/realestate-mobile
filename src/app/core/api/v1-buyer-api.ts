import { Injectable } from '@angular/core';
import { BuyerApi, PAGE_SIZE } from './buyer-api';
import { CATEGORIES, Category, PropertyDetail, PropertyPage, PropertySummary, RawExtras, SearchFilter, Session, TransactionType, extras, titleOf } from './models';

export interface Envelope<T> {
  success: boolean;
  data: T;
  meta?: { page?: number; limit?: number; total?: number };
}

export interface V1Property extends RawExtras {
  id: string;
  title: string;
  category: string | null;
  transactionType: TransactionType;
  bedrooms?: number | null;
  price: { amount: number };
  location: { locality: string };
  media: { coverImage?: string | null; has360Tour?: boolean; images?: string[]; panorama?: string | null };
}

interface V1Session {
  accessToken: string;
  refreshToken: string;
  user: { email: string };
}

const MOST_BEDROOMS = 20;

export function fromV1(raw: V1Property): PropertyDetail {
  return {
    id: raw.id,
    title: titleOf(raw),
    locality: raw.location.locality,
    category: CATEGORIES.includes(raw.category as Category) ? (raw.category as Category) : null,
    transactionType: raw.transactionType,
    bedrooms: raw.bedrooms ?? 0,
    priceRupees: raw.price.amount,
    coverImage: raw.media.coverImage ?? null,
    has360: Boolean(raw.media.has360Tour),
    images: raw.media.images ?? (raw.media.coverImage ? [raw.media.coverImage] : []),
    panorama: raw.media.panorama || null,
    ...extras(raw),
  };
}

export function toV1Query(filter: SearchFilter, page: number): Record<string, string | number> {
  const query: Record<string, string | number> = {
    transactionType: filter.transactionType, sort: filter.sort, page, limit: PAGE_SIZE,
  };
  if (filter.locality.trim()) query['locality'] = filter.locality.trim();
  if (filter.categories.length) query['category'] = filter.categories.join(',');
  if (filter.bedrooms.length) {
    const fiveOrMore = Array.from({ length: MOST_BEDROOMS - 4 }, (_, i) => i + 5);
    query['bedrooms'] = filter.bedrooms.flatMap((n) => (n === 5 ? fiveOrMore : [n])).join(',');
  }
  if (filter.minRupees) query['minPrice'] = filter.minRupees;
  if (filter.maxRupees) query['maxPrice'] = filter.maxRupees;
  return query;
}

/** The /api/v1 contract agreed with the backend work (design document sections 7.6, 9 and 19). */
@Injectable()
export class V1BuyerApi extends BuyerApi {
  readonly storesSavedHomes = true;

  async search(filter: SearchFilter, page: number): Promise<PropertyPage> {
    const reply = await this.http.send<Envelope<V1Property[]>>('GET', '/api/v1/properties', { query: toV1Query(filter, page) });
    const total = reply.meta?.total ?? null;
    return {
      items: reply.data.map(fromV1),
      hasMore: total === null ? reply.data.length === PAGE_SIZE : page * PAGE_SIZE < total,
      total,
    };
  }

  async property(id: string): Promise<PropertyDetail> {
    return fromV1((await this.http.send<Envelope<V1Property>>('GET', `/api/v1/properties/${encodeURIComponent(id)}`)).data);
  }

  login(email: string, password: string): Promise<Session> {
    return this.signIn('/api/v1/auth/login', email, password);
  }

  register(email: string, password: string): Promise<Session> {
    return this.signIn('/api/v1/auth/register', email, password);
  }

  async logout(refreshToken: string | null): Promise<void> {
    await this.http.send('POST', '/api/v1/auth/logout', { body: { refreshToken } });
  }

  async savedHomes(): Promise<PropertySummary[]> {
    const lists = (await this.http.send<Envelope<{ isDefault: boolean; items: V1Property[] }[]>>('GET', '/api/v1/shortlists', { session: true })).data;
    return (lists.find((list) => list.isDefault)?.items ?? []).map(fromV1);
  }

  async saveHome(id: string): Promise<void> {
    await this.http.send('POST', '/api/v1/shortlists/default/items', { body: { propertyId: id }, session: true });
  }

  async unsaveHome(id: string): Promise<void> {
    await this.http.send('DELETE', `/api/v1/shortlists/default/items/${encodeURIComponent(id)}`, { session: true });
  }

  private async signIn(path: string, email: string, password: string): Promise<Session> {
    const { data } = await this.http.send<Envelope<V1Session>>('POST', path, { body: { email, password } });
    return { accessToken: data.accessToken, refreshToken: data.refreshToken, email: data.user.email };
  }
}
