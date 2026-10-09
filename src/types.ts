export type ObraStatus = 'planejamento' | 'em_andamento' | 'concluida' | ''

export interface ObraFormData {
  cliente: { nome: string; telefone: string }
  obra: {
    nome: string; cep: string; cidade: string; rua: string; bairro: string
    dataInicio: string; previsaoTermino: string; status: ObraStatus
  }
  financeiro: { valorObra: string; valorMaterial: string; valorMaoDeObra: string; outrosCustos: string }
  responsaveis: { vendedor: string; pintor: string; observacoes: string }
  comissao: { tipo: 'captada' | 'repassada' | ''; percentual: string }
}

export const emptyObra: ObraFormData = {
  cliente: { nome: '', telefone: '' },
  obra: { nome: '', cep: '', cidade: '', rua: '', bairro: '', dataInicio: '', previsaoTermino: '', status: '' },
  financeiro: { valorObra: '', valorMaterial: '', valorMaoDeObra: '', outrosCustos: '' },
  responsaveis: { vendedor: '', pintor: '', observacoes: '' },
  comissao: { tipo: '', percentual: '35' },
}
