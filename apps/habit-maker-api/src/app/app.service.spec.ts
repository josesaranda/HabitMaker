import { Test } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { AppService } from './app.service';

describe('AppService', () => {
  let service: AppService;
  const dataSource = { query: vi.fn().mockResolvedValue([{ '?column?': 1 }]) };

  beforeAll(async () => {
    const app = await Test.createTestingModule({
      providers: [
        AppService,
        { provide: getDataSourceToken(), useValue: dataSource },
      ],
    }).compile();

    service = app.get<AppService>(AppService);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  describe('ping', () => {
    it('should return "pong"', () => {
      expect(service.ping()).toEqual({ message: 'pong' });
    });
  });

  describe('health', () => {
    it('checks database readiness and returns "ok"', async () => {
      await expect(service.health()).resolves.toEqual({ status: 'ok' });
      expect(dataSource.query).toHaveBeenCalledWith('SELECT 1');
    });

    it('returns a generic service unavailable error when the database fails', async () => {
      dataSource.query.mockRejectedValueOnce(
        new Error('database connection details'),
      );

      await expect(service.health()).rejects.toMatchObject({
        status: 503,
        message: 'Database unavailable',
      });
    });

    it('times out a stalled database readiness check', async () => {
      vi.useFakeTimers();
      dataSource.query.mockReturnValueOnce(new Promise(() => {}));

      const readiness = service.health();
      const rejectedReadiness = expect(readiness).rejects.toMatchObject({
        status: 503,
        message: 'Database unavailable',
      });
      await vi.advanceTimersByTimeAsync(3_000);
      await rejectedReadiness;
    });
  });
});
