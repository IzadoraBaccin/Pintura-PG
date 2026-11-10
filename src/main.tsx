import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './global.css'
import './login.css'
import './home.css'
import './clientes.css'
import './crm.css'
import './obras.css'
import './nova-obra.css'
import './vendas.css'
import './financeiro.css'
import './comissoes.css'
import './vendedores.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>,
)
