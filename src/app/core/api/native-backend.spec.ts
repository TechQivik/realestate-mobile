import { HttpErrorResponse, HttpRequest, HttpResponse } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { toApiError } from './api-error';
import { NativeBackend } from './native-backend';

describe('NativeBackend', () => {
  const backend = new NativeBackend();
  const reply = (status: number, data: unknown) =>
    vi.spyOn(backend, 'send').mockResolvedValue({ status, data, headers: {}, url: '' });
  afterEach(() => vi.restoreAllMocks());

  it('sends the body and token, and returns the parsed reply', async () => {
    const call = reply(201, { message: 'ok' });
    const request = new HttpRequest('POST', 'https://x.test/api/enquiries', { phone: '9000000001' }).clone({ setHeaders: { Authorization: 'Bearer t' } });
    const answer = (await firstValueFrom(backend.handle(request))) as HttpResponse<unknown>;
    expect(answer.body).toEqual({ message: 'ok' });
    expect(call.mock.calls[0][0]).toMatchObject({
      method: 'POST', data: { phone: '9000000001' }, headers: { Authorization: 'Bearer t', 'Content-Type': 'application/json' },
    });
  });

  it('turns error replies and lost connections into the errors the app knows', async () => {
    const failure = () => firstValueFrom(backend.handle(new HttpRequest('GET', 'https://x.test/a'))).catch((e: HttpErrorResponse) => toApiError(e).kind);
    reply(401, '{"error":"Wrong email or password"}');
    expect(await failure()).toBe('wrongPassword');
    vi.spyOn(backend, 'send').mockRejectedValue(new Error('UnknownHostException'));
    expect(await failure()).toBe('offline');
  });
});
