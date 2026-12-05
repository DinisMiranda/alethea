const env = process.env;

export const config = {
  serviceName: 'notifications',
  port: Number(env.PORT ?? 3000),
  logLevel: env.LOG_LEVEL ?? 'info',
  mongoUrl: env.MONGO_URL ?? 'mongodb://localhost:27018/notifications',
  rabbitUrl: env.RABBITMQ_URL,
  jwtPublicKey: env.JWT_PUBLIC_KEY,
  jwtPublicKeyFile: env.JWT_PUBLIC_KEY_FILE,
  campaignsUrl: env.CAMPAIGNS_URL ?? 'http://campaigns:3000',
};
