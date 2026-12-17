import { validateProductionConfig } from './production-config';

describe('validateProductionConfig', () => {
  const validProductionEnvironment = {
    NODE_ENV: 'production',
    JWT_SECRET: 'a-unique-production-secret-with-at-least-32-characters',
    POSTGRES_HOST: 'db',
    POSTGRES_PASSWORD: 'a-unique-database-password',
  };

  it('does not impose production requirements in development', () => {
    expect(() =>
      validateProductionConfig({ NODE_ENV: 'development' }),
    ).not.toThrow();
  });

  it('accepts a strong JWT secret and optional skipped admin seed', () => {
    expect(() =>
      validateProductionConfig(validProductionEnvironment),
    ).not.toThrow();
  });

  it('rejects a missing, short, or known placeholder JWT secret', () => {
    expect(() =>
      validateProductionConfig({
        ...validProductionEnvironment,
        JWT_SECRET: '',
      }),
    ).toThrow('JWT_SECRET');
    expect(() =>
      validateProductionConfig({
        ...validProductionEnvironment,
        JWT_SECRET: 'short',
      }),
    ).toThrow('JWT_SECRET');
    expect(() =>
      validateProductionConfig({
        ...validProductionEnvironment,
        JWT_SECRET: 'local-development-secret-change-before-deploy',
      }),
    ).toThrow('JWT_SECRET');
  });

  it('rejects missing and placeholder PostgreSQL passwords', () => {
    expect(() =>
      validateProductionConfig({
        ...validProductionEnvironment,
        POSTGRES_PASSWORD: '',
      }),
    ).toThrow('POSTGRES_PASSWORD');
    expect(() =>
      validateProductionConfig({
        ...validProductionEnvironment,
        POSTGRES_PASSWORD: 'habitmaker-local-password',
      }),
    ).toThrow('POSTGRES_PASSWORD');
  });

  it('requires both admin seed fields and rejects placeholder credentials', () => {
    expect(() =>
      validateProductionConfig({
        ...validProductionEnvironment,
        ADMIN_EMAIL: 'admin@example.com',
      }),
    ).toThrow('Set both ADMIN_EMAIL and ADMIN_PASSWORD');
    expect(() =>
      validateProductionConfig({
        ...validProductionEnvironment,
        ADMIN_EMAIL: 'admin@habitmaker.local',
        ADMIN_PASSWORD: 'replace-with-a-unique-admin-password',
      }),
    ).toThrow('must not contain placeholder values');
  });
});
