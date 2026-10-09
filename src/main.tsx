import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './styles.css'
import './prototype.css'
import './profile.css'
import './vendors.css'
import './seller-summary.css'
import './validation.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode><App /></StrictMode>,
)
