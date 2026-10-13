import type { ObraFormData } from '../types'

/** Persistência será implementada na API MySQL, com autenticação. */
export async function salvarObra(_dados: ObraFormData): Promise<void> {
  throw new Error('Obra não salva: conexão com o banco ainda não configurada.')
}
