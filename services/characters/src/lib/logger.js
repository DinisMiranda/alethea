import pino from 'pino';
import { config } from '../config.js';

/** Logs em JSON para o stdout: o Docker recolhe-os e o Loki/Grafana agrega-os. */
export const logger = pino({
  level: config.logLevel,
  base: { service: config.serviceName },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: ['req.headers.authorization', 'password', '*.password'],
});
