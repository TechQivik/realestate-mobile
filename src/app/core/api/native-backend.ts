import { HttpBackend, HttpErrorResponse, HttpEvent, HttpHeaders, HttpRequest, HttpResponse } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { CapacitorHttp, HttpOptions } from '@capacitor/core';
import { Observable } from 'rxjs';

/**
 * Sends requests with the phone's own network code instead of the web view's.
 * The web view only accepts replies from servers that list the app's address in CORS_ORIGIN.
 */
@Injectable()
export class NativeBackend implements HttpBackend {
  /** Replaced in tests. */
  send = (options: HttpOptions) => CapacitorHttp.request(options);

  handle(request: HttpRequest<unknown>): Observable<HttpEvent<unknown>> {
    return new Observable((subscriber) => {
      const url = request.urlWithParams;
      const headers: Record<string, string> = { Accept: 'application/json' };
      for (const name of request.headers.keys()) headers[name] = request.headers.get(name) ?? '';
      if (request.body !== null) headers['Content-Type'] = 'application/json';

      this.send({
        url, method: request.method, headers, data: request.body ?? undefined,
        responseType: 'json', connectTimeout: 60_000, readTimeout: 60_000,
      }).then(
        (reply) => {
          const details = { headers: new HttpHeaders(reply.headers), status: reply.status, url };
          const body = parse(reply.data);
          if (reply.status >= 200 && reply.status < 300) {
            subscriber.next(new HttpResponse({ ...details, body }));
            subscriber.complete();
          } else {
            subscriber.error(new HttpErrorResponse({ ...details, error: body }));
          }
        },
        // Status 0 is how the rest of the app recognises a missing connection.
        (error: unknown) => subscriber.error(new HttpErrorResponse({ error, status: 0, url })),
      );
    });
  }
}

/** The phone side usually parses JSON already, but leaves it as text for some error replies. */
function parse(data: unknown): unknown {
  if (typeof data !== 'string') return data;
  try {
    return JSON.parse(data);
  } catch {
    return data;
  }
}
