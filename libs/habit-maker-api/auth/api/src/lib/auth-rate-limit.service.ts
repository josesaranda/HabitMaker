import { HttpException, HttpStatus, Injectable } from '@nestjs/common';
import { createHash } from 'node:crypto';

interface RateLimitOptions {
  ipLimit?: number;
  accountLimit?: number;
  countSuccessfulRequests?: boolean;
}

interface AttemptState {
  attempts: number;
  blockedUntil: number;
  lastAttemptAt: number;
}

@Injectable()
export class AuthRateLimitService {
  private readonly attempts = new Map<string, AttemptState>();
  private readonly windowMs = 15 * 60 * 1000;
  private readonly baseBackoffMs = 60 * 1000;
  private readonly maximumBackoffMs = 60 * 60 * 1000;
  private readonly maximumEntries = 20_000;

  async execute<T>(
    scope: string,
    ipAddress: string | undefined,
    account: string | undefined,
    action: () => Promise<T>,
    options: RateLimitOptions = {},
  ): Promise<T> {
    const keys = this.getKeys(scope, ipAddress, account);
    const limits = {
      ip: options.ipLimit ?? 20,
      account: options.accountLimit ?? 5,
    };

    this.assertAllowed(keys);
    if (options.countSuccessfulRequests) {
      this.recordAttempt(keys, limits);
    }

    try {
      const result = await action();
      if (!options.countSuccessfulRequests) {
        this.clearAccountAttempt(scope, account);
      }
      return result;
    } catch (error) {
      if (!options.countSuccessfulRequests) {
        this.recordAttempt(keys, limits);
      }
      throw error;
    }
  }

  private getKeys(
    scope: string,
    ipAddress: string | undefined,
    account: string | undefined,
  ): { ip?: string; account?: string } {
    const keys: { ip?: string; account?: string } = {};
    if (ipAddress) {
      keys.ip = `${scope}:ip:${ipAddress}`;
    }
    if (account) {
      const accountHash = createHash('sha256')
        .update(account.trim().toLowerCase())
        .digest('hex');
      keys.account = `${scope}:account:${accountHash}`;
    }
    return keys;
  }

  private assertAllowed(keys: { ip?: string; account?: string }): void {
    const now = Date.now();
    this.prune(now);
    const blockedUntil = [keys.ip, keys.account]
      .filter((key): key is string => key !== undefined)
      .reduce(
        (latest, key) =>
          Math.max(latest, this.getActiveState(key, now)?.blockedUntil ?? 0),
        0,
      );

    if (blockedUntil > now) {
      const retryAfterSeconds = Math.ceil((blockedUntil - now) / 1000);
      throw new HttpException(
        {
          message: 'Too many attempts. Please try again later.',
          retryAfterSeconds,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    const hasNewKey = [keys.ip, keys.account].some(
      (key) => key !== undefined && !this.attempts.has(key),
    );
    if (hasNewKey && this.attempts.size >= this.maximumEntries) {
      throw new HttpException(
        'Rate limiter is temporarily at capacity. Please try again later.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private recordAttempt(
    keys: { ip?: string; account?: string },
    limits: { ip: number; account: number },
  ): void {
    const now = Date.now();
    this.prune(now);
    if (keys.ip) {
      this.increment(keys.ip, limits.ip, now);
    }
    if (keys.account) {
      this.increment(keys.account, limits.account, now);
    }
  }

  private increment(key: string, limit: number, now: number): void {
    let state = this.getActiveState(key, now);
    if (!state) {
      state = { attempts: 0, blockedUntil: 0, lastAttemptAt: now };
      this.attempts.set(key, state);
    }

    state.attempts += 1;
    state.lastAttemptAt = now;
    if (state.attempts >= limit) {
      const backoffExponent = Math.min(state.attempts - limit, 10);
      const backoffMs = Math.min(
        this.baseBackoffMs * 2 ** backoffExponent,
        this.maximumBackoffMs,
      );
      state.blockedUntil = now + backoffMs;
    }
  }

  private clearAccountAttempt(
    scope: string,
    account: string | undefined,
  ): void {
    if (!account) {
      return;
    }

    const accountHash = createHash('sha256')
      .update(account.trim().toLowerCase())
      .digest('hex');
    this.attempts.delete(`${scope}:account:${accountHash}`);
  }

  private getActiveState(key: string, now: number): AttemptState | undefined {
    const state = this.attempts.get(key);
    if (!state) {
      return undefined;
    }
    if (state.blockedUntil > now) {
      return state;
    }
    if (now - state.lastAttemptAt >= this.windowMs) {
      this.attempts.delete(key);
      return undefined;
    }
    return state;
  }

  private prune(now: number): void {
    for (const key of this.attempts.keys()) {
      this.getActiveState(key, now);
    }
  }
}
