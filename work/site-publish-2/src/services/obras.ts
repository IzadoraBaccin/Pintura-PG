import type { ObraFormData } from '../types'

/** Centraliza persistência; futuramente esta função chamará a API. */
export async function salvarObra(dados: ObraFormData): Promise<void> {
  const obras = JSON.parse(localStorage.getItem('obras') ?? '[]') as ObraFormData[]
  localStorage.setItem('obras', JSON.stringify([...obras, dados]))
}
