import { useEffect, useState } from 'react';
import { request } from './api';

export interface FinancialTotals {
 projectCount: number;
 missingGrossCount: number;
 unassignedCount: number;
 lossCount: number;
 gross: string | null;
 material: string;
 labor: string;
 additionalCosts: string;
 operatingCosts: string;
 contourFee: string | null;
 expenses: string;
 profit: string | null;
}

export interface SellerFinancials {
 id: string;
 name: string;
 totals: FinancialTotals;
}

interface FinancialResponses {
 summary: FinancialTotals;
 'home-summary': FinancialTotals & { ongoingProjects: number };
 sellers: { sellers: (SellerFinancials & { monthlyGoal: string | null })[]; unassigned: FinancialTotals };
 me: SellerFinancials;
}

export const saveSellerMonthlyGoal = (id: string, goal: number) =>
 request<{ monthlyGoal: string }>('/financial/sellers/' + encodeURIComponent(id) + '/goal', {
  method: 'PATCH',
  body: JSON.stringify({ goal: goal.toFixed(2) }),
 });

type FinancialState<T> =
 | { status: 'loading' | 'preview' }
 | { status: 'error'; message: string }
 | { status: 'ready'; data: T };

export function useFinancial<T extends keyof FinancialResponses>(endpoint: T, preview: boolean) {
 const [result, setResult] = useState<{ endpoint: T; state: FinancialState<FinancialResponses[T]> }>();
 useEffect(() => {
  if (preview) return;
  const controller = new AbortController();
  request<FinancialResponses[T]>('/financial/' + endpoint, { signal: controller.signal })
   .then(data => {
    if (!controller.signal.aborted) setResult({ endpoint, state: { status: 'ready', data } });
   })
   .catch((error: Error) => {
    if (!controller.signal.aborted) setResult({ endpoint, state: { status: 'error', message: error.message } });
   });
  return () => controller.abort();
 }, [endpoint, preview]);

 const pending: FinancialState<FinancialResponses[T]> = { status: preview ? 'preview' : 'loading' };
 return !preview && result?.endpoint === endpoint ? result.state : pending;
}
