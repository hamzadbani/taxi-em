import { useEffect } from 'react'

/** Old marketing-site `/facture` → dispatch app under `/dashboard/facture`. */
export default function FactureToDashboardRedirect() {
  useEffect(() => {
    const base = `${window.location.origin}/dashboard`
    window.location.replace(`${base}/facture${window.location.search}`)
  }, [])
  return (
    <div className="dispatch-redirect-fallback" role="status">
      Redirection…
    </div>
  )
}
