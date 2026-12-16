import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '@habit-maker/auth-data-access';
import { LanguageService } from '@habit-maker/i18n-data-access';
import { provideTranslocoTesting } from '@habit-maker/test-support';
import { AppUpdateService } from '@habit-maker/settings-data-access';
import { DESKTOP_API_URL_STORAGE_KEY } from '@habit-maker/shared-data-access';
import { SettingsUser } from './settings-user';

describe('SettingsUser desktop server settings', () => {
  const authService = {
    getUserEmail: vi.fn(() => 'person@example.com'),
    getSessions: vi.fn(() => of([])),
    clearLocalSession: vi.fn(() => {
      localStorage.removeItem('habitmaker.authToken');
      sessionStorage.removeItem('habitmaker.authToken');
    }),
  };
  const languageService = {
    language: signal<'en' | 'es'>('en'),
    setLanguage: vi.fn(),
  };

  beforeEach(() => {
    localStorage.removeItem(DESKTOP_API_URL_STORAGE_KEY);
    localStorage.removeItem('habitmaker.authToken');
    sessionStorage.removeItem('habitmaker.authToken');
    authService.clearLocalSession.mockClear();
    authService.getSessions.mockClear();
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({ status: 'ok' }),
      })),
    );
    Object.defineProperty(window, '__TAURI_INTERNALS__', {
      configurable: true,
      value: {},
    });
  });

  afterEach(() => {
    delete (window as Window & { __TAURI_INTERNALS__?: unknown })
      .__TAURI_INTERNALS__;
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  async function createComponent() {
    await TestBed.configureTestingModule({
      imports: [SettingsUser],
      providers: [
        provideTranslocoTesting(),
        provideRouter([]),
        { provide: AuthService, useValue: authService },
        { provide: LanguageService, useValue: languageService },
        {
          provide: AppUpdateService,
          useValue: { checkForUpdates: vi.fn(async () => 'up-to-date') },
        },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent(SettingsUser);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture;
  }

  async function submitServerUrl(
    fixture: Awaited<ReturnType<typeof createComponent>>,
    apiUrl: string,
  ): Promise<void> {
    const element = fixture.nativeElement as HTMLElement;
    const input = element.querySelector<HTMLInputElement>('#server-api-url')!;
    input.value = apiUrl;
    input.dispatchEvent(new Event('input'));
    input
      .closest('form')!
      .dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('clears the local session only after confirming a server change', async () => {
    localStorage.setItem(
      DESKTOP_API_URL_STORAGE_KEY,
      'https://server-a.example.com/api',
    );
    localStorage.setItem('habitmaker.authToken', 'server-a-token');
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true);
    const fixture = await createComponent();

    await submitServerUrl(fixture, 'https://server-b.example.com/api');

    expect(confirm).toHaveBeenCalledOnce();
    expect(authService.clearLocalSession).toHaveBeenCalledOnce();
    expect(localStorage.getItem(DESKTOP_API_URL_STORAGE_KEY)).toBe(
      'https://server-b.example.com/api',
    );
    expect(localStorage.getItem('habitmaker.authToken')).toBeNull();
  });

  it('does not save or clear the session when the server change is canceled', async () => {
    localStorage.setItem(
      DESKTOP_API_URL_STORAGE_KEY,
      'https://server-a.example.com/api',
    );
    localStorage.setItem('habitmaker.authToken', 'server-a-token');
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const fixture = await createComponent();

    await submitServerUrl(fixture, 'https://server-b.example.com/api');

    expect(authService.clearLocalSession).not.toHaveBeenCalled();
    expect(localStorage.getItem(DESKTOP_API_URL_STORAGE_KEY)).toBe(
      'https://server-a.example.com/api',
    );
    expect(localStorage.getItem('habitmaker.authToken')).toBe('server-a-token');
  });

  it('preserves the session when saving the unchanged server URL', async () => {
    localStorage.setItem(
      DESKTOP_API_URL_STORAGE_KEY,
      'https://server-a.example.com/api',
    );
    localStorage.setItem('habitmaker.authToken', 'server-a-token');
    const confirm = vi.spyOn(window, 'confirm');
    const fixture = await createComponent();

    await submitServerUrl(fixture, 'https://server-a.example.com/api');

    expect(confirm).not.toHaveBeenCalled();
    expect(authService.clearLocalSession).not.toHaveBeenCalled();
    expect(localStorage.getItem('habitmaker.authToken')).toBe('server-a-token');
  });
});
