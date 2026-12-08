import { z } from 'zod';
import { OPERATIONAL_PASSWORD_LENGTH, OPERATIONAL_PASSWORD_MAX_LENGTH, SUPERADMIN_PASSWORD_LENGTH, passwordLengthMessage } from '../src/password-policy.js';

export const fail = (status, message) => Object.assign(new Error(message), { status });
export const transaction = (db, operation) => db.$transaction(operation, { isolationLevel: 'Serializable' });
export const email = z.string().trim().email().max(191).transform(value => value.toLowerCase());
const operationalLengthMessage = passwordLengthMessage(OPERATIONAL_PASSWORD_LENGTH, OPERATIONAL_PASSWORD_MAX_LENGTH);
export const operationalPassword = z.string()
 .min(OPERATIONAL_PASSWORD_LENGTH, operationalLengthMessage)
 .max(OPERATIONAL_PASSWORD_MAX_LENGTH, operationalLengthMessage);
export const superadminPassword = z.string().length(SUPERADMIN_PASSWORD_LENGTH, passwordLengthMessage(SUPERADMIN_PASSWORD_LENGTH));
export const brandSelect = { nomeExibicao: true, logo: true, corPrincipal: true, corSecundaria: true };
export const companyForSession = { ativa: true, ...brandSelect };

export function audit(db, atorId, empresaId, acao, recursoId, detalhes = {}) {
 return db.auditoria.create({ data: { atorId, empresaId, acao, recursoId, detalhes } });
}

export function accountAvailable(user) {
 if (!user || user.deleteUserDate) return false;
 if (user.perfil === 'SUPERADMIN') return user.empresaId === null;
 return ['ADMINISTRADOR', 'VENDEDOR'].includes(user.perfil) && Boolean(user.empresaId && user.empresa?.ativa);
}
