import './FactureSignatureStamp.css'

/** public/cachet-em-taxi.png — root path so /facture still resolves correctly with base ./ */
function publicAsset(file: string) {
  const b = import.meta.env.BASE_URL
  const root = b === './' || b === '' ? '/' : b.endsWith('/') ? b : `${b}/`
  return `${root}${file.replace(/^\//, '')}`
}
const CACHET_EM_TAXI_PNG = publicAsset('cachet-em-taxi.png')

type Props = {
  signatureLabel: string
}

export default function FactureSignatureStamp({ signatureLabel }: Props) {
  return (
    <div className="invoice-signature-block">
      <span className="invoice-signature-label">{signatureLabel}</span>
      <div className="invoice-cachet" aria-label={signatureLabel}>
        <div className="invoice-cachet-border">
          <img
            src={CACHET_EM_TAXI_PNG}
            alt=""
            className="invoice-cachet-photo"
            decoding="async"
          />
        </div>
      </div>
    </div>
  )
}
