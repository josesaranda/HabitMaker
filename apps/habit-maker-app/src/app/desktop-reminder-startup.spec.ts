import { TestBed } from '@angular/core/testing';
import { AuthService } from '@habit-maker/auth-data-access';
import { HabitService } from '@habit-maker/habits-data-access';
import { LanguageService } from '@habit-maker/i18n-data-access';
import { DesktopReminderService } from '@habit-maker/habits-data-access';

describe('Desktop reminder startup', () => {
  let service: DesktopReminderService;
  const requestPermission = vi.fn();

  beforeEach(async () => {
    (window as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__ = {};
    requestPermission.mockClear();
    vi.stubGlobal('Notification', {
      permission: 'default',
      requestPermission,
    });

    await TestBed.configureTestingModule({
      providers: [
        DesktopReminderService,
        {
          provide: AuthService,
          useValue: { isAuthenticated: () => true },
        },
        {
          provide: LanguageService,
          useValue: { language: () => 'en' },
        },
        {
          provide: HabitService,
          useValue: { getDueDesktopReminders: vi.fn() },
        },
      ],
    }).compileComponents();

    service = TestBed.inject(DesktopReminderService);
  });

  afterEach(() => {
    service.stop();
    vi.unstubAllGlobals();
    delete (window as { __TAURI_INTERNALS__?: unknown }).__TAURI_INTERNALS__;
  });

  it('does not request notification permission during automatic startup checks', () => {
    service.start();

    expect(requestPermission).not.toHaveBeenCalled();
  });
});
