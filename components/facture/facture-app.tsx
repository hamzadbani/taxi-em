"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FactureSignatureStamp } from "@/components/facture/facture-signature-stamp";
import {
  consumeReservationFacturePrefill,
  type FacturePrefillPayload,
} from "@/lib/facture-prefill-from-reservation";
import { factureT } from "@/lib/facture-i18n";
import "@/components/facture/facture.css";

const LEGAL_WEBSITE_HREF = "https://www.em-taxi.com/";
const LEGAL_EMAIL_HREF = "mailto:em.taxi.maroc@gmail.com";
const LEGAL_PHONE_HREF = "tel:+212762728706";

const pad2 = (n: number) => String(n).padStart(2, "0");

const initialTripTime = () => {
  const now = new Date();
  return `${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
};

type FactureFormData = {
  invoiceNumber: string;
  issueDate: string;
  clientName: string;
  clientEmail: string;
  clientPhone: string;
  clientLine2: string;
  tripDate: string;
  tripTime: string;
  route: string;
  details: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
};

const createDocumentNumber = (kind: "invoice" | "quote") => {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, "0")}${String(now.getDate()).padStart(2, "0")}`;
  const timePart = `${String(now.getHours()).padStart(2, "0")}${String(now.getMinutes()).padStart(2, "0")}`;
  return kind === "invoice"
    ? `FAC-${datePart}-${timePart}`
    : `DEV-${datePart}-${timePart}`;
};

const getTodayDate = () => new Date().toISOString().slice(0, 10);

const formatDateLocale = (iso: string) => {
  if (!iso) return "—";
  const d = new Date(`${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("fr-FR");
};

const formatTimeDisplay = (hhmm: string) =>
  hhmm && hhmm.includes(":") ? hhmm.replace(":", "h") : hhmm || "—";

function isLikelyIOS(): boolean {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent;
  if (/iPad|iPhone|iPod/.test(ua)) return true;
  if (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
    return true;
  return false;
}

function t(key: string): string {
  return factureT(key);
}

export function FactureApp() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const docKind: "invoice" | "quote" =
    searchParams?.get("type") === "quote" ? "quote" : "invoice";
  const isQuote = docKind === "quote";
  const lastSyncedKind = useRef<"invoice" | "quote">(docKind);

  const printRootRef = useRef<HTMLElement | null>(null);
  const [formData, setFormData] = useState<FactureFormData>(() => ({
    invoiceNumber: createDocumentNumber(docKind),
    issueDate: getTodayDate(),
    clientName: "",
    clientEmail: "",
    clientPhone: "",
    clientLine2: "",
    tripDate: getTodayDate(),
    tripTime: initialTripTime(),
    route: "",
    details: factureT("facture.defaultDetails"),
    quantity: 1,
    unitPrice: 0,
    vatRate: 12,
  }));

  useEffect(() => {
    if (lastSyncedKind.current === docKind) return;
    lastSyncedKind.current = docKind;
    setFormData((prev) => ({
      ...prev,
      invoiceNumber: createDocumentNumber(docKind),
    }));
  }, [docKind]);

  const mergeReservationPrefill = useCallback(
    (p: FacturePrefillPayload) => {
      const kind = searchParams?.get("type") === "quote" ? "quote" : "invoice";
      setFormData((prev) => ({
        ...prev,
        clientName: p.clientName,
        clientPhone: p.clientPhone,
        clientEmail: p.clientEmail ?? "",
        clientLine2: p.clientLine2 ?? "",
        tripDate: p.tripDate,
        tripTime: p.tripTime,
        route: p.route,
        quantity: Math.max(1, p.quantity || 1),
        unitPrice: Number.isFinite(p.unitPrice) ? p.unitPrice : 0,
        vatRate: Math.min(100, Math.max(0, p.vatRate ?? 12)),
        issueDate: getTodayDate(),
        invoiceNumber: createDocumentNumber(kind),
      }));
    },
    [searchParams]
  );

  useEffect(() => {
    const p = consumeReservationFacturePrefill();
    if (p) mergeReservationPrefill(p);
  }, [mergeReservationPrefill]);

  useEffect(() => {
    const onPrefill = () => {
      const p = consumeReservationFacturePrefill();
      if (p) mergeReservationPrefill(p);
    };
    window.addEventListener("em-taxi-facture-prefill", onPrefill);
    return () => window.removeEventListener("em-taxi-facture-prefill", onPrefill);
  }, [mergeReservationPrefill]);

  const subtotalHt = useMemo(
    () => formData.quantity * formData.unitPrice,
    [formData.quantity, formData.unitPrice]
  );
  const vatAmount = useMemo(
    () => subtotalHt * (formData.vatRate / 100),
    [subtotalHt, formData.vatRate]
  );
  const totalTtc = useMemo(() => subtotalHt + vatAmount, [subtotalHt, vatAmount]);

  const numberLocale = "fr-MA";
  const emptyDots = t("facture.emptyDots");
  const vatLabel = t("facture.totals.vat").replace(
    /\{\{rate\}\}/g,
    String(formData.vatRate)
  );

  const onPrint = useCallback(() => {
    const root = printRootRef.current;

    const printInNewWindow = () => {
      if (!root) {
        window.print();
        return;
      }
      const w = window.open("", "_blank");
      if (!w) {
        window.print();
        return;
      }
      const headHtml = [
        `<base href="${document.baseURI}">`,
        '<meta charset="utf-8">',
        '<meta name="viewport" content="width=device-width,initial-scale=1">',
        ...Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(
          (node) => (node as HTMLLinkElement).outerHTML
        ),
        ...Array.from(document.querySelectorAll("style")).map(
          (node) => node.outerHTML
        ),
        `<style>
          html, body { margin: 0; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          @media print {
            html, body { height: auto !important; min-height: 0 !important; overflow: visible !important; }
          }
        </style>`,
      ].join("");
      w.document.open();
      w.document.write(
        `<!DOCTYPE html><html><head>${headHtml}</head><body>${root.outerHTML}</body></html>`
      );
      w.document.close();
      const trigger = () => {
        w.focus();
        w.print();
      };
      if (w.document.readyState === "complete") {
        setTimeout(trigger, 300);
      } else {
        w.addEventListener("load", () => setTimeout(trigger, 300), { once: true });
      }
    };

    if (isLikelyIOS()) {
      printInNewWindow();
      return;
    }

    root?.scrollIntoView({ block: "start", behavior: "auto" });
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTimeout(() => window.print(), 50);
      });
    });
  }, []);

  const setDocKind = (kind: "invoice" | "quote") => {
    const q = new URLSearchParams(searchParams?.toString() ?? "");
    if (kind === "quote") q.set("type", "quote");
    else q.delete("type");
    const s = q.toString();
    const base = pathname ?? "/facture";
    router.replace(s ? `${base}?${s}` : base);
  };

  return (
    <main className="facture-page facture-page-auth">
      <section className="facture-controls no-print">
        <div className="facture-controls-intro">
          <div
            className="facture-doc-type-toggle"
            role="group"
            aria-label={t("facture.docTypeToggleAria")}
          >
            <button
              type="button"
              className={`facture-doc-type-btn${docKind === "invoice" ? " is-active" : ""}`}
              onClick={() => setDocKind("invoice")}
              aria-pressed={docKind === "invoice"}
            >
              {t("facture.docTypeInvoice")}
            </button>
            <button
              type="button"
              className={`facture-doc-type-btn${docKind === "quote" ? " is-active" : ""}`}
              onClick={() => setDocKind("quote")}
              aria-pressed={docKind === "quote"}
            >
              {t("facture.docTypeQuote")}
            </button>
          </div>
          <h1>
            {isQuote
              ? t("facture.generatorTitleQuote")
              : t("facture.generatorTitle")}
          </h1>
          <p>
            {isQuote
              ? t("facture.generatorSubtitleQuote")
              : t("facture.generatorSubtitle")}
          </p>
          <p className="facture-privacy-note" role="note">
            {t("facture.pdfNotStoredNotice")}
          </p>
        </div>
        <div className="facture-actions">
          <Link href="/" className="facture-secondary-btn facture-btn-link no-print">
            {t("facture.returnHome")}
          </Link>
          <button type="button" className="facture-primary-btn" onClick={onPrint}>
            {t("facture.printPdf")}
          </button>
        </div>
      </section>

      <section className="facture-layout">
        <form
          className="facture-form no-print"
          onSubmit={(event) => event.preventDefault()}
        >
          <label htmlFor="invoiceNumber">
            {isQuote
              ? t("facture.form.quoteNumber")
              : t("facture.form.invoiceNumber")}
          </label>
          <input
            id="invoiceNumber"
            type="text"
            value={formData.invoiceNumber}
            onChange={(event) =>
              setFormData((prev) => ({
                ...prev,
                invoiceNumber: event.target.value,
              }))
            }
          />

          <label htmlFor="issueDate">{t("facture.form.issueDate")}</label>
          <input
            id="issueDate"
            type="date"
            value={formData.issueDate}
            onChange={(event) =>
              setFormData((prev) => ({ ...prev, issueDate: event.target.value }))
            }
          />

          <label htmlFor="clientName">{t("facture.form.clientName")}</label>
          <input
            id="clientName"
            type="text"
            value={formData.clientName}
            onChange={(event) =>
              setFormData((prev) => ({ ...prev, clientName: event.target.value }))
            }
            placeholder={t("facture.form.clientNamePlaceholder")}
          />

          <label htmlFor="clientLine2">{t("facture.form.clientLine2")}</label>
          <input
            id="clientLine2"
            type="text"
            value={formData.clientLine2}
            onChange={(event) =>
              setFormData((prev) => ({ ...prev, clientLine2: event.target.value }))
            }
            placeholder={t("facture.form.clientLine2Placeholder")}
          />

          <label htmlFor="clientEmail">{t("facture.form.clientEmail")}</label>
          <input
            id="clientEmail"
            type="email"
            value={formData.clientEmail}
            onChange={(event) =>
              setFormData((prev) => ({ ...prev, clientEmail: event.target.value }))
            }
            placeholder={t("facture.form.clientEmailPlaceholder")}
          />

          <label htmlFor="clientPhone">{t("facture.form.clientPhone")}</label>
          <input
            id="clientPhone"
            type="text"
            value={formData.clientPhone}
            onChange={(event) =>
              setFormData((prev) => ({ ...prev, clientPhone: event.target.value }))
            }
            placeholder={t("facture.form.clientPhonePlaceholder")}
          />

          <label htmlFor="tripDate">{t("facture.form.tripDate")}</label>
          <input
            id="tripDate"
            type="date"
            value={formData.tripDate}
            onChange={(event) =>
              setFormData((prev) => ({ ...prev, tripDate: event.target.value }))
            }
          />

          <label htmlFor="tripTime">{t("facture.form.tripTime")}</label>
          <input
            id="tripTime"
            type="time"
            value={formData.tripTime}
            onChange={(event) =>
              setFormData((prev) => ({ ...prev, tripTime: event.target.value }))
            }
          />

          <label htmlFor="route">{t("facture.form.route")}</label>
          <input
            id="route"
            type="text"
            value={formData.route}
            onChange={(event) =>
              setFormData((prev) => ({ ...prev, route: event.target.value }))
            }
            placeholder={t("facture.form.routePlaceholder")}
          />

          <label htmlFor="details">{t("facture.form.details")}</label>
          <textarea
            id="details"
            value={formData.details}
            onChange={(event) =>
              setFormData((prev) => ({ ...prev, details: event.target.value }))
            }
            rows={4}
          />

          <label htmlFor="quantity">{t("facture.form.quantity")}</label>
          <input
            id="quantity"
            type="number"
            min={1}
            step={1}
            value={formData.quantity}
            onChange={(event) =>
              setFormData((prev) => ({
                ...prev,
                quantity: Number(event.target.value) || 1,
              }))
            }
          />

          <label htmlFor="unitPrice">{t("facture.form.unitPrice")}</label>
          <input
            id="unitPrice"
            type="number"
            min={0}
            step={1}
            value={formData.unitPrice}
            onChange={(event) =>
              setFormData((prev) => ({
                ...prev,
                unitPrice: Number(event.target.value) || 0,
              }))
            }
          />

          <label htmlFor="vatRate">{t("facture.form.vatRate")}</label>
          <input
            id="vatRate"
            type="number"
            min={0}
            max={100}
            step={0.5}
            value={formData.vatRate}
            onChange={(event) =>
              setFormData((prev) => ({
                ...prev,
                vatRate: Number(event.target.value) || 0,
              }))
            }
          />
        </form>

        <article
          ref={printRootRef}
          className="invoice-doc print-zone"
          dir="ltr"
          aria-label={
            isQuote ? t("facture.previewAriaQuote") : t("facture.previewAria")
          }
        >
          <header className="invoice-doc-top">
            <div className="invoice-doc-brand">
              <img
                src="/logo-facture.png"
                alt="EM Taxi Touristique"
                className="invoice-doc-logo"
                width={200}
                height={70}
                decoding="async"
              />
              <div className="invoice-doc-brand-text">
                <div className="invoice-doc-company-name">
                  {t("facture.company.name")}
                </div>
                <div className="invoice-doc-tagline-row" aria-hidden>
                  <span className="invoice-doc-tagline-line" />
                  <span className="invoice-doc-tagline">
                    {t("facture.company.line2")}
                  </span>
                  <span className="invoice-doc-tagline-line" />
                </div>
                <div className="invoice-doc-address">
                  {t("facture.company.address")}
                </div>
              </div>
            </div>
            <div className="invoice-doc-title">
              {isQuote ? t("facture.docTitleQuote") : t("facture.docTitle")}
            </div>
          </header>

          <section className="invoice-doc-columns">
            <div className="invoice-doc-col">
              <div className="invoice-doc-col-label">
                {isQuote ? t("facture.fromLabelQuote") : t("facture.fromLabel")}
              </div>
              <div className="invoice-doc-col-body invoice-doc-upper">
                <div>{t("facture.company.name")}</div>
                <div>{t("facture.company.line2")}</div>
                <div>{t("facture.company.address")}</div>
              </div>
            </div>
            <div className="invoice-doc-col">
              <div className="invoice-doc-col-label">
                {isQuote ? t("facture.toLabelQuote") : t("facture.toLabel")}
              </div>
              <div className="invoice-doc-col-body invoice-doc-upper">
                <div>{t("facture.clientSalutation")}</div>
                <div>{formData.clientName || emptyDots}</div>
                <div>{formData.clientLine2 || emptyDots}</div>
                <div>
                  {t("facture.clientEmailPrefix")}{" "}
                  {formData.clientEmail || emptyDots}
                </div>
                <div>
                  {t("facture.clientTelPrefix")}{" "}
                  {formData.clientPhone || emptyDots}
                </div>
              </div>
            </div>
            <div className="invoice-doc-col invoice-doc-col-meta">
              <div>
                <div className="invoice-doc-col-label">
                  {isQuote
                    ? t("facture.quoteNoLabel")
                    : t("facture.invoiceNoLabel")}
                </div>
                <div className="invoice-doc-meta-value">{formData.invoiceNumber}</div>
              </div>
              <div>
                <div className="invoice-doc-col-label">
                  {t("facture.tripDateLabel")}
                </div>
                <div className="invoice-doc-meta-value">
                  {formatDateLocale(formData.tripDate)}
                </div>
              </div>
              <div>
                <div className="invoice-doc-col-label">
                  {t("facture.tripTimeLabel")}
                </div>
                <div className="invoice-doc-meta-value">
                  {formatTimeDisplay(formData.tripTime)}
                </div>
              </div>
            </div>
          </section>

          <div className="invoice-sheet">
            <div className="invoice-table-scroll">
              <table className="invoice-grid-table">
                <colgroup>
                  <col className="invoice-col-id" />
                  <col className="invoice-col-desc" />
                  <col className="invoice-col-qty" />
                  <col className="invoice-col-num" />
                  <col className="invoice-col-num" />
                </colgroup>
                <thead>
                  <tr>
                    <th className="invoice-th-id">{t("facture.table.id")}</th>
                    <th className="invoice-th-desc">
                      {t("facture.table.description")}
                    </th>
                    <th className="invoice-th-qty">
                      {t("facture.table.quantity")}
                    </th>
                    <th className="invoice-th-num">{t("facture.table.price")}</th>
                    <th className="invoice-th-num">{t("facture.table.total")}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="invoice-td-id">1</td>
                    <td className="invoice-td-desc">
                      <span className="invoice-desc-main">
                        {formData.details || "—"}
                      </span>
                      {formData.route ? (
                        <span className="invoice-desc-sub">{formData.route}</span>
                      ) : null}
                    </td>
                    <td className="invoice-td-qty">{formData.quantity}</td>
                    <td className="invoice-td-num">
                      {formData.unitPrice.toLocaleString(numberLocale)}
                    </td>
                    <td className="invoice-td-num">
                      {subtotalHt.toLocaleString(numberLocale)}
                    </td>
                  </tr>
                  <tr className="invoice-totals-inline-row">
                    <td className="invoice-totals-label" colSpan={4}>
                      {t("facture.totals.subtotal")}
                    </td>
                    <td className="invoice-totals-value">
                      {subtotalHt.toLocaleString(numberLocale)}
                    </td>
                  </tr>
                  <tr className="invoice-totals-inline-row">
                    <td className="invoice-totals-label" colSpan={4}>
                      {vatLabel}
                    </td>
                    <td className="invoice-totals-value">
                      {vatAmount.toLocaleString(numberLocale)}
                    </td>
                  </tr>
                  <tr className="invoice-totals-inline-row invoice-totals-inline-row--ttc">
                    <td
                      className="invoice-totals-label invoice-totals-strong"
                      colSpan={4}
                    >
                      {t("facture.totals.totalTtc")}
                    </td>
                    <td className="invoice-totals-value invoice-totals-strong">
                      {totalTtc.toLocaleString(numberLocale)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          <p className="invoice-question">
            {isQuote ? t("facture.questionLineQuote") : t("facture.questionLine")}
          </p>

          {!isQuote ? (
            <FactureSignatureStamp signatureLabel={t("facture.signatureLabel")} />
          ) : null}

          <footer className="invoice-legal-footer">
            <div className="invoice-legal-sep" role="separator" />
            <div className="invoice-legal-body">
              <p className="invoice-legal-intro">{t("facture.legalFooter.intro")}</p>
              <p className="invoice-legal-row">
                <span className="invoice-legal-label">
                  {t("facture.legalFooter.addressLabel")}
                </span>
                {" : "}
                {t("facture.legalFooter.address")}
              </p>
              <p className="invoice-legal-row">
                <span className="invoice-legal-label">
                  {t("facture.legalFooter.taxIdLabel")}
                </span>
                {" : "}
                {t("facture.legalFooter.taxId")}
                <span className="invoice-legal-punct" aria-hidden="true">
                  {" "}
                  ·{" "}
                </span>
                <span className="invoice-legal-label">
                  {t("facture.legalFooter.profTaxLabel")}
                </span>
                {" : "}
                {t("facture.legalFooter.profTax")}
              </p>
              <p className="invoice-legal-row invoice-legal-row--contact">
                <span className="invoice-legal-item">
                  <span className="invoice-legal-label">
                    {t("facture.legalFooter.websiteLabel")}
                  </span>
                  {" : "}
                  <a href={LEGAL_WEBSITE_HREF} target="_blank" rel="noreferrer">
                    {t("facture.legalFooter.websiteDisplay")}
                  </a>
                </span>
                <span className="invoice-legal-item">
                  <span className="invoice-legal-label">
                    {t("facture.legalFooter.phoneLabel")}
                  </span>
                  {" : "}
                  <a href={LEGAL_PHONE_HREF}>{t("facture.legalFooter.phoneDisplay")}</a>
                </span>
                <span className="invoice-legal-item">
                  <span className="invoice-legal-label">
                    {t("facture.legalFooter.emailLabel")}
                  </span>
                  {" : "}
                  <a href={LEGAL_EMAIL_HREF}>{t("facture.legalFooter.email")}</a>
                </span>
              </p>
            </div>
          </footer>
        </article>
      </section>
    </main>
  );
}
