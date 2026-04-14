import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { LanguageProvider } from './contexts/LanguageContext'
import { AppErrorBoundary } from './components/AppErrorBoundary'
import App from './App.tsx'
import { registerServiceWorker } from './lib/register-service-worker'
import './index.css'

const NotFound = lazy(() => import('./components/NotFound'))
const DispatchLogin = lazy(() => import('./components/DispatchLogin'))
const FactureToDashboardRedirect = lazy(
  () => import('./components/FactureToDashboardRedirect'),
)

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
              <Route
                path="/login"
                element={
                  <Suspense fallback={null}>
                    <DispatchLogin />
                  </Suspense>
                }
              />
              <Route
                path="/facture"
                element={
                  <Suspense fallback={null}>
                    <FactureToDashboardRedirect />
                  </Suspense>
                }
              />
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
  registerServiceWorker()
}
