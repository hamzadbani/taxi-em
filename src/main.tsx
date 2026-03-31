import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { LanguageProvider } from './contexts/LanguageContext'
import { AppErrorBoundary } from './components/AppErrorBoundary'
import App from './App.tsx'
import './index.css'

const NotFound = lazy(() => import('./components/NotFound'))
const Facture = lazy(() => import('./components/Facture'))

const rootEl = document.getElementById('root')
if (rootEl) {
  try {
    createRoot(rootEl).render(
      <StrictMode>
        <AppErrorBoundary>
          <LanguageProvider>
            <BrowserRouter>
            <Routes>
              <Route path="/" element={<App />} />
              <Route path="/facture" element={<Suspense fallback={null}><Facture /></Suspense>} />
              <Route path="*" element={<Suspense fallback={null}><NotFound /></Suspense>} />
            </Routes>
            </BrowserRouter>
          </LanguageProvider>
        </AppErrorBoundary>
      </StrictMode>,
    )
  } catch (e) {
    console.error('React init error', e)
  }
}
