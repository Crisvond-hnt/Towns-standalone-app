import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import TempTalk from './TempTalk.tsx'
import './index.css'

// Simple routing based on URL path
const currentPath = window.location.pathname

const AppComponent = currentPath === '/temptalk' ? TempTalk : App

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppComponent />
  </StrictMode>,
)
