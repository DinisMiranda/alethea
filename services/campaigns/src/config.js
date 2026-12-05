const env = process.env;

export const config = {
  serviceName: 'campaigns',
  port: Number(env.PORT ?? 3000),
  logLevel: env.LOG_LEVEL ?? 'info',
  databaseUrl: env.DATABASE_URL ?? 'postgres://alethea:alethea@localhost:5433/campaigns',
  rabbitUrl: env.RABBITMQ_URL,
  jwtPublicKey: env.JWT_PUBLIC_KEY,
  jwtPublicKeyFile: env.JWT_PUBLIC_KEY_FILE,
  authUrl: env.AUTH_URL ?? 'http://auth:3000',
};
