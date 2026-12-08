import { useRef, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react';

const monthFormat = new Intl.DateTimeFormat('pt-BR', { month: 'long' });
const dateFormat = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full' });
const todayFormat = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Sao_Paulo' });
const months = Array.from({ length: 12 }, (_, index) => monthFormat.format(new Date(2000, index, 1)));
const weekdays = ['Domingo', 'Segunda-feira', 'Terça-feira', 'Quarta-feira', 'Quinta-feira', 'Sexta-feira', 'Sábado'];

export default function ProjectDatePicker({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
 const dialog = useRef<HTMLDialogElement>(null);
 const [month, setMonth] = useState(0);
 const [year, setYear] = useState(() => new Date().getFullYear());
 const [yearInput, setYearInput] = useState(String(year));
 const [today, setToday] = useState('');
 const firstDay = new Date(year, month, 1).getDay();
 const days = new Date(year, month + 1, 0).getDate();
 const title = `Calendário: ${label}`;

 function open() {
  const todayIso = todayFormat.format(new Date());
  setToday(todayIso);
  const selected = new Date(`${value}T12:00:00`);
  const current = value && Number.isFinite(selected.getTime()) && selected.getFullYear() >= 1000 ? selected : new Date(`${todayIso}T12:00:00`);
  setMonth(current.getMonth());
  setYear(current.getFullYear());
  setYearInput(String(current.getFullYear()));
  dialog.current?.showModal();
 }

 function moveMonth(offset: number) {
  const next = new Date(year, month + offset, 1);
  setMonth(next.getMonth());
  setYear(next.getFullYear());
  setYearInput(String(next.getFullYear()));
 }

 return <>
  <button type="button" className="project-date-picker" aria-label={`Abrir calendário: ${label}`} aria-haspopup="dialog" onClick={open}><CalendarDays size={18} aria-hidden="true"/></button>
  <dialog ref={dialog} className="project-calendar" lang="pt-BR" aria-label={title}>
   <h3>{label}</h3>
   <div className="project-calendar-navigation">
    <button type="button" aria-label="Mês anterior" disabled={year === 1000 && month === 0} onClick={() => moveMonth(-1)}><ChevronLeft size={18}/></button>
    <select aria-label="Mês" value={month} onChange={e => setMonth(Number(e.currentTarget.value))}>
     {months.map((name, index) => <option key={name} value={index}>{name}</option>)}
    </select>
    <input aria-label="Ano" type="number" min="1000" max="9999" value={yearInput} onChange={e => {
     setYearInput(e.currentTarget.value);
     const enteredYear = e.currentTarget.valueAsNumber;
     if (e.currentTarget.validity.valid && Number.isInteger(enteredYear)) setYear(enteredYear);
    }} onBlur={() => setYearInput(String(year))}/>
    <button type="button" aria-label="Próximo mês" disabled={year === 9999 && month === 11} onClick={() => moveMonth(1)}><ChevronRight size={18}/></button>
   </div>
   <div className="project-calendar-days">
    {weekdays.map(day => <abbr key={day} title={day}>{day.slice(0, 3)}</abbr>)}
    {Array.from({ length: firstDay }, (_, index) => <span key={`empty-${index}`} aria-hidden="true"/>)}
    {Array.from({ length: days }, (_, index) => {
     const day = index + 1;
     const iso = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
     return <button key={iso} type="button" aria-label={dateFormat.format(new Date(year, month, day))} aria-current={iso === today ? 'date' : undefined} aria-pressed={iso === value} onClick={() => {
      onChange(iso);
      dialog.current?.close();
     }}>{day}</button>;
    })}
   </div>
   <button type="button" className="project-calendar-close" onClick={() => dialog.current?.close()}>Fechar</button>
  </dialog>
 </>;
}
