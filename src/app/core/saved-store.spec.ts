import { TestBed } from '@angular/core/testing';
import { ApiError } from './api/api-error';
import { BuyerApi } from './api/buyer-api';
import { PropertySummary } from './api/models';
import { SessionStore } from './auth/session-store';
import { SavedStore } from './saved-store';
import { LocalStore } from './storage/local-store';

const home = (id: string): PropertySummary => ({
  id, title: id, locality: 'Porur', category: 'PLOT', transactionType: 'SALE', bedrooms: 0, priceRupees: 1, coverImage: null, has360: false, sample: false, bathrooms: 0, areaSqft: 0, possession: null,
});

describe('SavedStore', () => {
  let online: boolean;
  let email: string | null;
  let onServer: string[];
  let store: SavedStore;

  beforeEach(() => {
    online = true;
    email = 'a@example.test';
    onServer = ['x'];
    const call = async <T>(work: () => T): Promise<T> => {
      if (!online) throw new ApiError('offline');
      return work();
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: LocalStore, useValue: { get: async () => null, set: async () => undefined } },
        { provide: SessionStore, useValue: { signedIn: () => email !== null, email: () => email } },
        {
          provide: BuyerApi,
          useValue: {
            storesSavedHomes: true,
            savedHomes: () => call(() => onServer.map(home)),
            saveHome: (id: string) => call(() => {
              if (id === 'gone') throw new ApiError('notFound');
              onServer = [id, ...onServer];
            }),
            unsaveHome: (id: string) => call(() => { onServer = onServer.filter((other) => other !== id); }),
          },
        },
      ],
    });
    store = TestBed.inject(SavedStore);
  });
  const ids = () => store.homes().map((item) => item.id);

  it('keeps a change made offline and sends it later', async () => {
    await store.sync();
    online = false;
    await store.toggle(home('a'));
    await store.sync();
    expect(ids()).toEqual(['a', 'x']);
    expect(onServer).toEqual(['x']);
    online = true;
    await store.sync();
    expect(onServer).toEqual(['a', 'x']);
  });

  it('adds homes saved before sign-in to the account', async () => {
    email = null;
    await store.toggle(home('guest'));
    email = 'a@example.test';
    await store.sync();
    expect(ids()).toEqual(['guest', 'x']);
  });

  it('drops a home that was taken down, without blocking the rest', async () => {
    email = null;
    await store.toggle(home('gone'));
    await store.toggle(home('b'));
    email = 'a@example.test';
    await store.sync();
    expect(ids()).toEqual(['b', 'x']);
  });
});
