const env = process.env;

export const config = {
  serviceName: 'auth',
  port: Number(env.PORT ?? 3000),
  logLevel: env.LOG_LEVEL ?? 'info',
  databaseUrl: env.DATABASE_URL ?? 'postgres://alethea:alethea@localhost:5432/auth',
  rabbitUrl: env.RABBITMQ_URL,
  jwtPrivateKey: env.JWT_PRIVATE_KEY,
  jwtPrivateKeyFile: env.JWT_PRIVATE_KEY_FILE,
  jwtPublicKey: env.JWT_PUBLIC_KEY,
  jwtPublicKeyFile: env.JWT_PUBLIC_KEY_FILE,
  jwtExpiresIn: env.JWT_EXPIRES_IN ?? '7d',
  smtpUrl: env.SMTP_URL,
  mailFrom: env.MAIL_FROM || 'Alethea <nao-responder@alethea.pt>',
};
