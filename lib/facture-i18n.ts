/**
 * French copy (aligned with src/locales/fr.json → facture).
 * Invoices/quotes are client-side only: nothing is persisted as PDF or document data on the server or in MySQL.
 */
const factureMessages = {
  defaultDetails: "Service de transport touristique",
  missingConfigError: "Configuration login manquante dans .env",
  invalidCredentials: "Identifiants incorrects.",
  loginTitle: "Connexion Facture",
  loginSubtitle: "Connectez-vous pour acceder a l'espace facture.",
  missingEnvHint: "Ajoutez les identifiants dans le fichier .env.",
  emailLabel: "Gmail",
  emailPlaceholder: "email@exemple.com",
  passwordLabel: "Mot de passe",
  passwordPlaceholder: "Entrez le mot de passe",
  loginButton: "Se connecter",
  returnHome: "Retour à l'accueil",
  generatorTitle: "Generateur de Facture",
  generatorTitleQuote: "Generateur de devis",
  generatorSubtitle:
    "Renseignez les informations puis imprimez ou exportez en PDF.",
  generatorSubtitleQuote:
    "Renseignez les informations du devis, puis imprimez ou exportez en PDF.",
  docTypeToggleAria: "Type de document",
  docTypeInvoice: "Facture",
  docTypeQuote: "Devis",
  logout: "Deconnexion",
  printPdf: "Imprimer / PDF",
  pdfNotStoredNotice:
    "Les factures et devis ne sont pas enregistrés en base de données ni sur le serveur. Le PDF est produit uniquement dans votre navigateur (Imprimer → Enregistrer au format PDF).",
  previewAria: "Apercu de facture",
  previewAriaQuote: "Apercu de devis",
  docTitle: "FACTURE",
  docTitleQuote: "DEVIS",
  tripDateLabel: "Date de course",
  tripTimeLabel: "Heure",
  fromLabel: "Facture de",
  fromLabelQuote: "Devis etabli par",
  toLabel: "Facture à",
  toLabelQuote: "Devis adresse a",
  invoiceNoLabel: "Facture n°",
  quoteNoLabel: "Devis n°",
  clientSalutation: "M./Mme :",
  clientEmailPrefix: "EMAIL :",
  clientTelPrefix: "TEL :",
  signatureLabel: "Signature :",
  questionLine:
    "Si vous avez une question concernant la presente facture, n'hesitez pas a nous contacter.",
  questionLineQuote:
    "Pour toute question concernant ce devis, contactez-nous.",
  emptyDots: "………………………",
  company: {
    name: "EM-Taxi",
    line2: "TRANSPORT TOURISTIQUE",
    address: "Av. Mohammed V, Rue Moreno, Rabat 11025",
  },
  legalFooter: {
    intro: "EM-Taxi transport touristique",
    addressLabel: "Siège social",
    address: "av. Mohammed V, Rue Moreno, Rabat 11025",
    taxIdLabel: "N° d'identification fiscale",
    taxId: "47259175",
    profTaxLabel: "Numéro d'identification à la taxe professionnelle",
    profTax: "28502650",
    websiteLabel: "Site web",
    websiteDisplay: "www.em-taxi.com",
    phoneLabel: "TEL",
    phoneDisplay: "+212 762 728 706",
    emailLabel: "EMAIL",
    email: "em.taxi.maroc@gmail.com",
  },
  totals: {
    subtotal: "Sous-total",
    vat: "TVA {{rate}}%",
    totalTtc: "Total TTC",
  },
  form: {
    invoiceNumber: "Numero facture",
    quoteNumber: "Numero de devis",
    issueDate: "Date emission",
    tripTime: "Heure de course",
    vatRate: "TVA (%)",
    clientName: "Client",
    clientLine2: "Ligne 2 client (optionnel)",
    clientLine2Placeholder: "Societe, complement…",
    clientNamePlaceholder: "Nom complet",
    clientEmail: "Email client",
    clientEmailPlaceholder: "client@email.com",
    clientPhone: "Telephone client",
    clientPhonePlaceholder: "+212 6 00 00 00 00",
    tripDate: "Date course",
    route: "Trajet",
    routePlaceholder: "Marrakech -> Agadir",
    details: "Details service",
    quantity: "Quantite",
    unitPrice: "Prix unitaire (MAD)",
  },
  table: {
    id: "ID",
    description: "Description",
    quantity: "Qte",
    price: "Prix (DH)",
    total: "Total (DH)",
  },
} as const;

type Nested = typeof factureMessages;

function getNested(obj: unknown, parts: string[]): string | undefined {
  let cur: unknown = obj;
  for (const p of parts) {
    if (cur === null || typeof cur !== "object" || !(p in cur)) return undefined;
    cur = (cur as Record<string, unknown>)[p];
  }
  return typeof cur === "string" ? cur : undefined;
}

/** Mimics `t('facture.*')` from the Vite app */
export function factureT(key: string): string {
  if (!key.startsWith("facture.")) return key;
  const path = key.slice("facture.".length).split(".");
  const v = getNested(factureMessages as unknown as Nested, path);
  return v ?? key;
}
