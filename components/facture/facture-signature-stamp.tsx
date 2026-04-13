"use client";

import "./facture-signature-stamp.css";

type Props = {
  signatureLabel: string;
};

export function FactureSignatureStamp({ signatureLabel }: Props) {
  return (
    <div className="invoice-signature-block">
      <span className="invoice-signature-label">{signatureLabel}</span>
      <div className="invoice-cachet" aria-label={signatureLabel}>
        <div className="invoice-cachet-border">
          <img
            src="/cachet-em-taxi.png"
            alt=""
            className="invoice-cachet-photo"
            decoding="async"
          />
        </div>
      </div>
    </div>
  );
}
