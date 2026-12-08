export interface AdditionalCost { id: string; description: string; value: number; }
export const projectStatuses = ['A iniciar', 'Em andamento', 'Concluída'] as const;
export type ProjectStatus = typeof projectStatuses[number];
export interface ProjectRecord {
 valueInformed?: boolean;
 netProfit?: number | null;
 id: string; sellerId?: string | null; updatedAt?: string; createdAt?: string; name: string; client: string; phone: string; street: string; number: string; district: string; city: string; cep: string; start: string; end: string; status: ProjectStatus | 'Não informado'; seller: string; painter: string; notes: string; value: number | null; material: number; labor: number; other: number; additionalCosts?: AdditionalCost[]; installments: number; paidInstallments: number; due: string; paymentMethod: string; commission: 'captada' | 'repassada'; photos: string[];
}
export const emptyProject: Omit<ProjectRecord, 'id'> = {
 name: '', client: '', phone: '', street: '', number: '', district: '', city: '', cep: '', start: '', end: '', status: 'A iniciar', seller: '', sellerId: null, painter: '', notes: '', value: null, valueInformed: false, material: 0, labor: 0, other: 0, additionalCosts: [], installments: 1, paidInstallments: 0, due: '', paymentMethod: 'Pix', commission: 'captada', photos: [],
};
