import nodemailer from 'nodemailer';
import { config } from '../config.js';
import { logger } from './logger.js';

const transporte = config.smtpUrl
  ? nodemailer.createTransport({ url: config.smtpUrl, connectionTimeout: 5000, greetingTimeout: 5000, socketTimeout: 10000 })
  : null;

/** Envia o código de recuperação. O código e o email nunca vão para os logs. */
export async function enviarCodigo({ para, codigo }) {
  if (!transporte) return logger.warn('SMTP_URL não definido: email de recuperação não enviado');
  await transporte.sendMail({
    from: config.mailFrom,
    to: para,
    subject: 'Recuperar o acesso à Alethea',
    text: `O teu código é ${codigo}\n\nEscreve-o na app para definires uma nova palavra-passe. É válido durante 15 minutos e só serve uma vez.\n\nSe não foste tu a pedir, ignora este email: a tua palavra-passe continua a mesma.`,
  });
  logger.info('email de recuperação enviado');
}
