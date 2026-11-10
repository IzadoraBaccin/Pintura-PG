import { useEffect, useId, useState } from 'react';

export default function CityInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
 const id = useId();
 const [cities, setCities] = useState<string[]>([]);
 const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
 const [attempt, setAttempt] = useState(0);
 useEffect(() => {
  const controller = new AbortController();
  let active = true;
  const timeout = window.setTimeout(() => controller.abort(), 12000);
  setStatus('loading');
  async function load() {
   try {
    const response = await fetch('https://servicodados.ibge.gov.br/api/v1/localidades/estados/41/municipios?orderBy=nome', { signal: controller.signal });
    if (!response.ok) throw new Error('Falha ao consultar cidades');
    const data: unknown = await response.json();
    if (!Array.isArray(data) || !data.length || !data.every(city => typeof city?.nome === 'string')) throw new Error('Lista de cidades inválida');
    if (active) {
     setCities([...new Set(data.map((city: { nome: string }) => city.nome))].sort((a, b) => a.localeCompare(b, 'pt-BR')));
     setStatus('ready');
    }
   } catch {
    if (active) setStatus('error');
   } finally {
    window.clearTimeout(timeout);
   }
  }
  void load();
  return () => { active = false; window.clearTimeout(timeout); controller.abort(); };
 }, [attempt]);
 return <div>
  <label htmlFor={id}>Cidade<input id={id} type="text" list={`${id}-cities`} autoComplete="address-level2" maxLength={150} placeholder="Exemplo: Francisco Beltrão" value={value} onChange={event => onChange(event.target.value)} aria-describedby={status !== 'ready' ? `${id}-status` : undefined}/></label>
  <datalist id={`${id}-cities`}>{cities.map(city => <option key={city} value={city}/>)}</datalist>
  {status !== 'ready' && <small id={`${id}-status`} role="status">{status === 'loading' ? 'Carregando cidades do Paraná…' : 'Não foi possível consultar o IBGE. Você pode digitar a cidade manualmente.'}</small>}
  {status === 'error' && <button type="button" className="text-button" onClick={() => setAttempt(current => current + 1)}>Tentar novamente</button>}
 </div>;
}
