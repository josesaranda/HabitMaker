type Environment = Record<string, string | undefined>;

const PLACEHOLDER_PATTERNS = [
  /^replace[-_ ]with/i,
  /^change[-_ ]me$/i,
  /^changeme$/i,
  /^habitmaker-local-password$/i,
  /local-development/i,
  /@habitmaker\.local$/i,
  /example\.(?:com|local)$/i,
];

export function validateProductionConfig(
  environment: Environment = process.env,
): void {
  if (environment['NODE_ENV'] !== 'production') return;

  const jwtSecret = environment['JWT_SECRET']?.trim() ?? '';
  if (jwtSecret.length < 32 || isPlaceholder(jwtSecret)) {
    throw new Error(
      'JWT_SECRET must be a unique, non-placeholder value of at least 32 characters in production.',
    );
  }

  const postgresPassword = environment['POSTGRES_PASSWORD']?.trim() ?? '';
  if (
    environment['POSTGRES_HOST']?.trim() &&
    (!postgresPassword || isPlaceholder(postgresPassword))
  ) {
    throw new Error(
      'POSTGRES_PASSWORD must be configured and must not be a placeholder in production.',
    );
  }

  const adminEmail = environment['ADMIN_EMAIL']?.trim() ?? '';
  const adminPassword = environment['ADMIN_PASSWORD']?.trim() ?? '';
  if (Boolean(adminEmail) !== Boolean(adminPassword)) {
    throw new Error(
      'Set both ADMIN_EMAIL and ADMIN_PASSWORD to seed the initial admin, or leave both empty.',
    );
  }

  if (
    adminEmail &&
    (isPlaceholder(adminEmail) || isPlaceholder(adminPassword))
  ) {
    throw new Error(
      'ADMIN_EMAIL and ADMIN_PASSWORD must not contain placeholder values.',
    );
  }
}

function isPlaceholder(value: string): boolean {
  return PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(value));
}
