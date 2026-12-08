import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { OPERATIONAL_PASSWORD_LENGTH, OPERATIONAL_PASSWORD_MAX_LENGTH, passwordLengthMessage } from '../password-policy.js';

function PasswordField({ label, name, min, max }: { label: string; name: string; min: number; max: number }) {
 const [visible, setVisible] = useState(false);
 return <label>{label}<span className="credential-field">
  <input name={name} type={visible ? 'text' : 'password'} autoComplete="new-password" required
   minLength={min} maxLength={max} />
  <button className="credential-toggle" type="button" aria-label={`${visible ? 'Ocultar' : 'Mostrar'} ${label.toLowerCase()}`}
   onClick={() => setVisible(!visible)}>{visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}</button>
 </span></label>;
}

export function PasswordFields({ label = 'Nova senha', length }: { label?: string; length?: number }) {
 const min = length ?? OPERATIONAL_PASSWORD_LENGTH;
 const max = length ?? OPERATIONAL_PASSWORD_MAX_LENGTH;
 return <>
  <PasswordField name="password" label={label} min={min} max={max} />
  <PasswordField name="confirmPassword" label="Confirmar senha" min={min} max={max} />
  <small>{passwordLengthMessage(min, max)}</small>
 </>;
}

export function confirmedPassword(form: FormData, length?: number) {
 const min = length ?? OPERATIONAL_PASSWORD_LENGTH;
 const max = length ?? OPERATIONAL_PASSWORD_MAX_LENGTH;
 const password = String(form.get('password') ?? '');
 if (password.length < min || password.length > max) throw new Error(passwordLengthMessage(min, max));
 if (password !== form.get('confirmPassword')) throw new Error('As senhas devem ser iguais.');
 return password;
}
