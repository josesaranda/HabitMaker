import { TooManyRequestsException } from '@nestjs/common';
import { AuthRateLimitService } from './auth-rate-limit.service';

describe('AuthRateLimitService', () => {
  let service: AuthRateLimitService;

  beforeEach(() => {
    vi.useFakeTimers();
    service = new AuthRateLimitService();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('blocks repeated failures for an account with an increasing backoff', async () => {
    const action = () => Promise.reject(new Error('Invalid credentials'));

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await expect(
        service.execute('auth', '192.0.2.1', 'user@example.com', action),
      ).rejects.toThrow('Invalid credentials');
    }

    await expect(
      service.execute('auth', '192.0.2.2', 'user@example.com', action),
    ).rejects.toThrow(TooManyRequestsException);

    vi.advanceTimersByTime(60_001);
    await expect(
      service.execute('auth', '192.0.2.2', 'user@example.com', action),
    ).rejects.toThrow('Invalid credentials');

    await expect(
      service.execute(
        'auth',
        '192.0.2.3',
        'user@example.com',
        () => Promise.resolve('ok'),
      ),
    ).rejects.toThrow(TooManyRequestsException);

    vi.advanceTimersByTime(120_001);
    await expect(
      service.execute(
        'auth',
        '192.0.2.3',
        'user@example.com',
        () => Promise.resolve('ok'),
      ),
    ).resolves.toBe('ok');
  });

  it('limits successful password-reset requests per account to prevent email spam', async () => {
    const sendResetEmail = () => Promise.resolve({ message: 'accepted' });

    for (let attempt = 0; attempt < 3; attempt += 1) {
      await expect(
        service.execute(
          'auth',
          '192.0.2.1',
          'user@example.com',
          sendResetEmail,
          { accountLimit: 3, countSuccessfulRequests: true },
        ),
      ).resolves.toEqual({ message: 'accepted' });
    }

    await expect(
      service.execute(
        'auth',
        '192.0.2.2',
        'USER@example.com',
        sendResetEmail,
        { accountLimit: 3, countSuccessfulRequests: true },
      ),
    ).rejects.toThrow(TooManyRequestsException);
  });

  it('limits repeated failures from one IP across different accounts', async () => {
    const action = () => Promise.reject(new Error('Invalid credentials'));

    for (let attempt = 0; attempt < 20; attempt += 1) {
      await expect(
        service.execute(
          'auth',
          '192.0.2.1',
          `user-${attempt}@example.com`,
          action,
        ),
      ).rejects.toThrow('Invalid credentials');
    }

    await expect(
      service.execute(
        'auth',
        '192.0.2.1',
        'another-user@example.com',
        action,
      ),
    ).rejects.toThrow(TooManyRequestsException);
  });

  it('allows a legitimate login after the failure window expires', async () => {
    const action = () => Promise.reject(new Error('Invalid credentials'));

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await expect(
        service.execute('auth', '192.0.2.1', 'user@example.com', action),
      ).rejects.toThrow('Invalid credentials');
    }

    vi.advanceTimersByTime(15 * 60 * 1000);
    await expect(
      service.execute(
        'auth',
        '192.0.2.1',
        'user@example.com',
        () => Promise.resolve('authenticated'),
      ),
    ).resolves.toBe('authenticated');
  });
});
