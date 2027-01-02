import { Injectable, inject } from '@angular/core';
import { ModalController } from '@ionic/angular';
import { BuyerApi } from '../api/buyer-api';
import { EnquiryStore } from '../enquiry-store';
import { SavedStore } from '../saved-store';
import { SessionStore } from './session-store';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(BuyerApi);
  private readonly session = inject(SessionStore);
  private readonly saved = inject(SavedStore);
  private readonly enquiries = inject(EnquiryStore);
  private readonly modals = inject(ModalController);

  async signIn(mode: 'login' | 'register', email: string, password: string): Promise<void> {
    const address = email.trim();
    await this.session.set(await (mode === 'login' ? this.api.login(address, password) : this.api.register(address, password)));
    void this.saved.sync();
  }

  async signOut(): Promise<void> {
    const refreshToken = this.session.session()?.refreshToken ?? null;
    await this.session.clear();
    this.enquiries.clear();
    await this.saved.forgetAccount();
    // Best effort: the phone is signed out even when the server can't be reached.
    await this.api.logout(refreshToken).catch(() => undefined);
  }

  /** Runs the sign-in sheet when needed. True when there is a signed-in user afterwards. */
  async ensureSignedIn(): Promise<boolean> {
    if (this.session.signedIn()) return true;
    const { AuthSheet } = await import('../../features/auth/auth-sheet');
    const modal = await this.modals.create({ component: AuthSheet });
    await modal.present();
    await modal.onDidDismiss();
    return this.session.signedIn();
  }
}
