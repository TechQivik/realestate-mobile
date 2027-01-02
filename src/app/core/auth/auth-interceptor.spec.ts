import { HttpClient, HttpContext, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { NEEDS_SESSION } from '../api/http';
import { SessionVault } from '../storage/session-vault';
import { authInterceptor } from './auth-interceptor';
import { SessionStore } from './session-store';

const tick = () => new Promise((resolve) => setTimeout(resolve));
const denied = { status: 401, statusText: 'Unauthorized' };

describe('authInterceptor', () => {
  let http: HttpClient;
  let server: HttpTestingController;
  let store: SessionStore;
  const get = (path: string, session = true) =>
    firstValueFrom(http.get(path, { context: new HttpContext().set(NEEDS_SESSION, session) })).catch((e: { status: number }) => e.status);
  const refreshCall = () => server.expectOne((r) => r.url.endsWith('/api/v1/auth/refresh'));

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        { provide: SessionVault, useValue: { read: async () => null, write: async () => undefined, clear: async () => undefined } },
      ],
    });
    http = TestBed.inject(HttpClient);
    server = TestBed.inject(HttpTestingController);
    store = TestBed.inject(SessionStore);
    await store.set({ accessToken: 'old', refreshToken: 'r1', email: 'a@example.test' });
  });
  afterEach(() => server.verify());

  it('refreshes once for parallel requests, then repeats both', async () => {
    const replies = Promise.all([get('/a'), get('/b')]);
    server.expectOne('/a').flush(null, denied);
    server.expectOne('/b').flush(null, denied);
    await tick();
    refreshCall().flush({ data: { accessToken: 'new', refreshToken: 'r2' } });
    await tick();
    for (const path of ['/a', '/b']) {
      const call = server.expectOne(path);
      expect(call.request.headers.get('Authorization')).toBe('Bearer new');
      call.flush(path);
    }
    expect(await replies).toEqual(['/a', '/b']);
    expect(store.session()?.refreshToken).toBe('r2');
  });

  it('signs out when the refresh token is refused', async () => {
    const reply = get('/a');
    server.expectOne('/a').flush(null, denied);
    await tick();
    refreshCall().flush(null, denied);
    expect(await reply).toBe(401);
    expect(store.signedIn()).toBe(false);
  });

  it('stays signed in when the refresh fails for lack of a connection', async () => {
    const reply = get('/a');
    server.expectOne('/a').flush(null, denied);
    await tick();
    refreshCall().error(new ProgressEvent('error'));
    expect(await reply).toBe(0);
    expect(store.signedIn()).toBe(true);
  });

  it('never sends the token with public requests', async () => {
    const reply = get('/public', false);
    const call = server.expectOne('/public');
    expect(call.request.headers.has('Authorization')).toBe(false);
    call.flush('ok');
    expect(await reply).toBe('ok');
  });
});
