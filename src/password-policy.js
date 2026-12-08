export const OPERATIONAL_PASSWORD_LENGTH = 8;
export const OPERATIONAL_PASSWORD_MAX_LENGTH = 20;
export const SUPERADMIN_PASSWORD_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 128;
export const passwordLengthMessage = (min, max = min) => min === max
 ? `Use exatamente ${min} caracteres.`
 : `Use de ${min} a ${max} caracteres.`;
