import { Test, TestingModule } from '@nestjs/testing';
import { getDataSourceToken } from '@nestjs/typeorm';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let app: TestingModule;

  beforeAll(async () => {
    app = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        {
          provide: getDataSourceToken(),
          useValue: { query: vi.fn().mockResolvedValue([{ '?column?': 1 }]) },
        },
      ],
    }).compile();
  });

  describe('ping', () => {
    it('should return "pong"', () => {
      const appController = app.get<AppController>(AppController);
      expect(appController.ping()).toEqual({ message: 'pong' });
    });
  });

  describe('health', () => {
    it('returns "ok" when the database is ready', async () => {
      const appController = app.get<AppController>(AppController);
      await expect(appController.health()).resolves.toEqual({ status: 'ok' });
    });
  });
});
