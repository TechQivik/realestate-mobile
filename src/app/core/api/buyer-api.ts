import { Injectable, inject } from '@angular/core';
import { ApiHttp } from './http';
import { Enquiry, PropertyDetail, PropertyPage, PropertySummary, SearchFilter, Session } from './models';

export const PAGE_SIZE = 20;

interface RawEnquiry {
  _id: string;
  email?: string;
  phone: string;
  property?: { _id: string; title: string } | null;
}

/** Everything the app asks of the backend. Screens depend on this, never on a specific contract. */
@Injectable()
export abstract class BuyerApi {
  protected readonly http = inject(ApiHttp);

  /** False means saved homes are kept on this phone only. */
  abstract readonly storesSavedHomes: boolean;

  abstract search(filter: SearchFilter, page: number): Promise<PropertyPage>;
  abstract property(id: string): Promise<PropertyDetail>;
  abstract login(email: string, password: string): Promise<Session>;
  abstract register(email: string, password: string): Promise<Session>;
  abstract logout(refreshToken: string | null): Promise<void>;
  abstract savedHomes(): Promise<PropertySummary[]>;
  abstract saveHome(id: string): Promise<void>;
  abstract unsaveHome(id: string): Promise<void>;

  /** Enquiries use the existing routes in both contracts, until lead endpoints exist. */
  async sendEnquiry(propertyId: string, phone: string): Promise<void> {
    await this.http.send('POST', '/api/enquiries', { body: { property: propertyId, phone }, session: true });
  }

  async enquiries(ownEmail: string): Promise<Enquiry[]> {
    const rows = await this.http.send<RawEnquiry[]>('GET', '/api/enquiries', { session: true });
    // The route also returns enquiries received on the user's own listings. Keep only the ones they sent.
    return rows
      .filter((row) => row.email?.toLowerCase() === ownEmail.toLowerCase())
      .map((row) => ({
        id: row._id,
        propertyId: row.property?._id ?? null,
        propertyTitle: row.property?.title ?? null,
        phone: row.phone,
        // The record has no date field. A MongoDB id starts with its creation time in seconds.
        createdAt: new Date(parseInt(row._id.slice(0, 8), 16) * 1000),
      }));
  }
}
