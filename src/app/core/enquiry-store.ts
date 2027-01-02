import { Injectable, inject, signal } from '@angular/core';
import { ApiError, toApiError } from './api/api-error';
import { BuyerApi } from './api/buyer-api';
import { Enquiry } from './api/models';
import { SessionStore } from './auth/session-store';

@Injectable({ providedIn: 'root' })
export class EnquiryStore {
  private readonly api = inject(BuyerApi);
  private readonly session = inject(SessionStore);

  readonly items = signal<Enquiry[] | null>(null);
  readonly error = signal<ApiError | null>(null);

  async load(): Promise<void> {
    const email = this.session.email();
    if (!email) return;
    try {
      const items = await this.api.enquiries(email);
      if (this.session.email() !== email) return;
      this.items.set(items);
      this.error.set(null);
    } catch (error) {
      if (this.session.email() === email) this.error.set(toApiError(error));
    }
  }

  async send(propertyId: string, phone: string): Promise<void> {
    await this.api.sendEnquiry(propertyId, phone);
    void this.load();
  }

  sentFor(propertyId: string): Enquiry | undefined {
    return this.items()?.find((item) => item.propertyId === propertyId);
  }

  clear(): void {
    this.items.set(null);
    this.error.set(null);
  }
}
