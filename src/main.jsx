import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { ThemeProvider } from './theme/ThemeProvider'
import { CricketProvider } from './context/CricketContext'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ThemeProvider>
      <CricketProvider>
        <App />
      </CricketProvider>
    </ThemeProvider>
  </StrictMode>,
)
