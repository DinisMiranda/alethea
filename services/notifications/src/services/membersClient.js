import { config } from '../config.js';
import { callService } from '../lib/http.js';
import { logger } from '../lib/logger.js';

/**
 * Os eventos de sessão e de dados só trazem a campanha: pedimos os membros ao serviço Campanhas
 * através do endpoint interno, que não é exposto pelo gateway.
 */
export async function fetchMembers(campaignId) {
  try {
    const res = await callService(`${config.campaignsUrl}/internal/campaigns/${campaignId}/members`, { timeoutMs: 3000 });
    return res.status === 200 ? res.body.map((m) => m.userId) : [];
  } catch (err) {
    logger.warn({ campaignId, err: err.message }, 'não foi possível obter os membros');
    throw err; // a mensagem volta para a fila e é tratada mais tarde
  }
}
