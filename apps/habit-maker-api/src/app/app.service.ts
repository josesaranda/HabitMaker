import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';

const HEALTH_CHECK_TIMEOUT_MS = 3_000;

@Injectable()
export class AppService {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  ping(): { message: string } {
    return { message: 'pong' };
  }

  async health(): Promise<{ status: string }> {
    let timeout: ReturnType<typeof setTimeout> | undefined;

    try {
      await Promise.race([
        this.dataSource.query('SELECT 1'),
        new Promise((_, reject) => {
          timeout = setTimeout(
            () => reject(new Error('Database readiness check timed out')),
            HEALTH_CHECK_TIMEOUT_MS,
          );
        }),
      ]);
    } catch {
      throw new ServiceUnavailableException('Database unavailable');
    } finally {
      if (timeout) clearTimeout(timeout);
    }

    return { status: 'ok' };
  }
}
