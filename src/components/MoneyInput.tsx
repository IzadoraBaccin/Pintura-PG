import { useState } from 'react';

const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export default function MoneyInput({ value, onChange }: { value: number | null; onChange: (value: number | null) => void }) {
 const [editing, setEditing] = useState(false);
 const [text, setText] = useState('');
 return <input type="text" inputMode="decimal" placeholder="R$ 0,00" value={editing ? text : value === null ? '' : currency.format(value)} onFocus={() => {
  setText(value === null ? '' : String(value).replace('.', ','));
  setEditing(true);
 }} onChange={event => {
  let next = event.target.value.replace(/R\$\s*/g, '').replace(/\s/g, '');
  // Permitir também valores colados com agrupamento no formato brasileiro.
  if (next.includes(',') && next.includes('.')) next = next.replace(/\./g, '');
  if (!/^\d*(?:[.,]\d{0,2})?$/.test(next)) return;
  const parsed = next === '' ? null : Number(next.replace(',', '.'));
  if (parsed !== null && (!Number.isFinite(parsed) || parsed > 999999999999.99)) return;
  setText(next);
  onChange(parsed);
 }} onBlur={() => setEditing(false)}/>;
}
