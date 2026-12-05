const env = process.env;

export const config = {
  serviceName: 'characters',
  port: Number(env.PORT ?? 3000),
  logLevel: env.LOG_LEVEL ?? 'info',
  mongoUrl: env.MONGO_URL ?? 'mongodb://localhost:27017/characters',
  rabbitUrl: env.RABBITMQ_URL,
  jwtPublicKey: env.JWT_PUBLIC_KEY,
  jwtPublicKeyFile: env.JWT_PUBLIC_KEY_FILE,
  campaignsUrl: env.CAMPAIGNS_URL ?? 'http://campaigns:3000',
};
