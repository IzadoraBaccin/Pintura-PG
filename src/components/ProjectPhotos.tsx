import { useRef, useState } from 'react';
import { Camera, ImagePlus } from 'lucide-react';

async function preparePhoto(file: File): Promise<string> {
 if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('Escolha uma imagem JPG, PNG ou WebP.');
 if (file.size > 20 * 1024 * 1024) throw new Error('Cada arquivo deve ter no máximo 20 MB.');
 const url = URL.createObjectURL(file);
 try {
  const image = new Image();
  image.src = url;
  await image.decode();
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(image.width * scale));
  canvas.height = Math.max(1, Math.round(image.height * scale));
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Não foi possível preparar a foto.');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const photo = canvas.toDataURL('image/jpeg', 0.8);
  if (photo.length > 1_400_000) throw new Error('Esta imagem ficou muito grande. Escolha uma foto menor.');
  return photo;
 } finally { URL.revokeObjectURL(url); }
}

export default function ProjectPhotos({ photos, onChange, onBusy }: { photos: string[]; onChange: (photos: string[]) => void; onBusy: (busy: boolean) => void }) {
 const gallery = useRef<HTMLInputElement>(null), camera = useRef<HTMLInputElement>(null);
 const [busy, setBusy] = useState(false), [error, setError] = useState('');
 async function add(files: File[]) {
  if (!files.length || busy) return;
  setError('');
  if (photos.length + files.length > 5) { setError('Adicione no máximo 5 fotos por obra.'); return; }
  setBusy(true); onBusy(true);
  try { onChange([...photos, ...await Promise.all(files.map(preparePhoto))]); }
  catch (err) { setError(err instanceof Error ? err.message : 'Não foi possível abrir a foto. Tente novamente.'); }
  finally { setBusy(false); onBusy(false); }
 }
 return <section className="project-photos" aria-labelledby="project-photos-title" aria-busy={busy}>
  <h3 id="project-photos-title">Fotos da obra</h3>
  <p>Opcional: até 5 fotos. JPG, PNG ou WebP, até 20 MB por arquivo.</p>
  <div className="photo-actions">
   <button type="button" disabled={busy || photos.length >= 5} onClick={() => gallery.current?.click()}><ImagePlus size={18}/>Adicionar foto</button>
   <button type="button" disabled={busy || photos.length >= 5} onClick={() => camera.current?.click()}><Camera size={18}/>Tirar foto</button>
  </div>
  <input ref={gallery} hidden type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e => { void add(Array.from(e.currentTarget.files ?? [])); e.currentTarget.value = ''; }}/>
  <input ref={camera} hidden type="file" accept="image/jpeg,image/png,image/webp" capture="environment" onChange={e => { void add(Array.from(e.currentTarget.files ?? [])); e.currentTarget.value = ''; }}/>
  <p>No celular, a câmera abre nos navegadores compatíveis. No computador, selecione um arquivo.</p>
  {busy && <p role="status">Preparando fotos...</p>}
  {error && <p className="form-error" role="alert">{error}</p>}
  <div className="photo-previews">{photos.map((photo, index) => <figure key={index}><img src={photo} alt={`Foto ${index + 1} da obra`}/><button type="button" disabled={busy} onClick={() => onChange(photos.filter((_, i) => i !== index))}>Remover foto {index + 1}</button></figure>)}</div>
 </section>;
}
