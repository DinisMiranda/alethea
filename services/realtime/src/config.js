const env = process.env;

export const config = {
  serviceName: 'realtime',
  port: Number(env.PORT ?? 3000),
  logLevel: env.LOG_LEVEL ?? 'info',
  databaseUrl: env.DATABASE_URL ?? 'postgres://alethea:alethea@localhost:5434/realtime',
  rabbitUrl: env.RABBITMQ_URL,
  jwtPublicKey: env.JWT_PUBLIC_KEY,
  jwtPublicKeyFile: env.JWT_PUBLIC_KEY_FILE,
  campaignsUrl: env.CAMPAIGNS_URL ?? 'http://campaigns:3000',
  charactersUrl: env.CHARACTERS_URL ?? 'http://characters:3000',
};
