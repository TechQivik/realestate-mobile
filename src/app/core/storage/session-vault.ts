import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { KeychainAccess, SecureStorage } from '@aparajita/capacitor-secure-storage';
import { Session } from '../api/models';

const KEY = 'session';

/**
 * Sign-in tokens. On a phone they go to the iOS Keychain or an Android Keystore-encrypted store.
 * STAND-IN in the browser preview: a browser has no secure store, so they last only for the tab.
 */
@Injectable({ providedIn: 'root' })
export class SessionVault {
  private readonly native = Capacitor.isNativePlatform();

  async read(): Promise<Session | null> {
    try {
      const value = this.native ? await SecureStorage.get(KEY) : sessionStorage.getItem(KEY);
      return typeof value === 'string' ? (JSON.parse(value) as Session) : null;
    } catch {
      // For example after a restore to a new phone, where the key is gone. Sign in again.
      return null;
    }
  }

  async write(session: Session): Promise<void> {
    const value = JSON.stringify(session);
    if (this.native) await SecureStorage.set(KEY, value, false, false, KeychainAccess.whenUnlockedThisDeviceOnly);
    else sessionStorage.setItem(KEY, value);
  }

  async clear(): Promise<void> {
    if (this.native) await SecureStorage.remove(KEY);
    else sessionStorage.removeItem(KEY);
  }
}
