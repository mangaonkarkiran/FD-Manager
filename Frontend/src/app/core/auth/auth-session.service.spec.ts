import { HttpErrorResponse } from '@angular/common/http';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthSessionService } from './auth-session.service';
import { environment } from '../../../environments/environment';

const AUTH_URL = `${environment.apiBaseUrl}/api/v1/auth`;
const TOKEN_KEY = 'fd-manager.access-token';

function tokenWithClaims(claims: object): string {
  const payload = btoa(JSON.stringify(claims))
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
  return `header.${payload}.signature`;
}

describe('AuthSessionService', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    http.verify();
    sessionStorage.clear();
  });

  it('stores the access token after successful username login', async () => {
    const service = TestBed.inject(AuthSessionService);
    const token = tokenWithClaims({
      sub: 'account-123',
      name: 'Test User',
      username: 'test_user',
      exp: Math.floor(Date.now() / 1000) + 3600,
    });
    const login = service.login('user', 'correct-password');
    const request = http.expectOne(`${AUTH_URL}/login`);
    expect(request.request.body).toEqual({
      username: 'user',
      password: 'correct-password',
    });
    request.flush({ accessToken: token });
    await login;

    expect(sessionStorage.getItem(TOKEN_KEY)).toBe(token);
    expect(await service.isAuthenticated()).toBeTrue();
    expect(await service.getUserId()).toBe('account-123');
    expect(service.getUserProfile()).toEqual({
      fullName: 'Test User',
      username: 'test_user',
    });
  });

  it('registers a user using username and recovery email', async () => {
    const service = TestBed.inject(AuthSessionService);
    const registration = service.register({
      fullName: 'Test User',
      username: 'test_user',
      email: 'test@example.com',
      password: 'correct-password',
    });
    const request = http.expectOne(`${AUTH_URL}/register`);
    expect(request.request.method).toBe('POST');
    request.flush({ message: 'Check your email.' });

    await expectAsync(registration).toBeResolvedTo('Check your email.');
  });

  it('discards expired tokens from the current browser session', async () => {
    sessionStorage.setItem(
      TOKEN_KEY,
      tokenWithClaims({ exp: Math.floor(Date.now() / 1000) - 1 }),
    );
    const service = TestBed.inject(AuthSessionService);

    expect(await service.isAuthenticated()).toBeFalse();
    expect(sessionStorage.getItem(TOKEN_KEY)).toBeNull();
  });

  it('surfaces API validation messages', () => {
    const service = TestBed.inject(AuthSessionService);
    const error = new HttpErrorResponse({
      status: 422,
      error: { detail: 'Enter a valid email address.' },
    });

    expect(service.errorMessage(error)).toBe('Enter a valid email address.');
  });
});
