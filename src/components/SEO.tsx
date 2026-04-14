import { useEffect, useMemo } from 'react';
import { useLanguage } from '../contexts/LanguageContext';

const SITE = 'https://em-taxi.com';
const LOCAL_ID = `${SITE}/#localbusiness`;
const TAXI_SERVICE_ID = `${SITE}/#taxi-service-airport`;

export default function SEO() {
    const { language } = useLanguage();

    useEffect(() => {
        document.documentElement.lang = language === 'ar' ? 'ar' : language === 'en' ? 'en' : 'fr';

        const updateMetaTag = (name: string, content: string, isProperty = false) => {
            const selector = isProperty ? `meta[property="${name}"]` : `meta[name="${name}"]`;
            let meta = document.querySelector(selector) as HTMLMetaElement;

            if (!meta) {
                meta = document.createElement('meta');
                if (isProperty) {
                    meta.setAttribute('property', name);
                } else {
                    meta.setAttribute('name', name);
                }
                document.head.appendChild(meta);
            }
            meta.setAttribute('content', content);
        };

        const seoContent = {
            fr: {
                title: 'Taxi Aéroport Rabat-Salé | Transfert & chauffeur privé 24/7 | EM Taxi',
                description:
                    'Taxi premium et transfert aéroport Rabat-Salé 24/7. Chauffeur privé Rabat, Salé, navette aéroport. Taxi touristique & transport premium. Réservez par téléphone ou WhatsApp.',
                keywords:
                    'taxi Rabat airport, taxi aéroport Rabat-Salé, transfert aéroport Rabat, chauffeur privé Rabat, transport touristique Maroc, taxi touristique Rabat-Salé, transport premium Rabat-Salé, navette aéroport Salé, taxi Rabat',
            },
            en: {
                title: 'Rabat-Salé Airport Taxi | Private Driver & Transfer 24/7 | EM Taxi',
                description:
                    'Premium airport taxi Rabat-Salé 24/7. Private chauffeur Rabat & Salé, airport shuttle, tourist taxi. Book by phone or WhatsApp.',
                keywords:
                    'taxi Rabat airport, Rabat-Salé airport taxi, Rabat airport transfer, private chauffeur Rabat, Morocco tourist transport, tourist taxi Rabat-Salé, premium transport Rabat Salé, airport shuttle Salé',
            },
            ar: {
                title: 'تاكسي مطار الرباط-سلا | نقل و سائق خاص 24/7 | EM Taxi',
                description:
                    'تاكسي مميز ومطار الرباط-سلا على مدار الساعة. سائق خاص بالرباط وسلا، نقل سياحي ونقل مميز. احجز بالهاتف أو واتساب.',
                keywords:
                    'taxi Rabat airport, تاكسي مطار الرباط, نقل المطار الرباط, سائق خاص الرباط, نقل سياحي المغرب, تاكسي سياحي الرباط سلا, نقل مميز الرباط سلا',
            },
        };

        const content = seoContent[language as keyof typeof seoContent] || seoContent.fr;

        document.title = content.title;
        updateMetaTag('title', content.title);
        updateMetaTag('description', content.description);
        updateMetaTag('keywords', content.keywords);
        updateMetaTag('og:title', content.title, true);
        updateMetaTag('og:description', content.description, true);
        updateMetaTag('twitter:title', content.title, false);
        updateMetaTag('twitter:description', content.description, false);

        const localeMap: Record<string, string> = {
            fr: 'fr_FR',
            en: 'en_US',
            ar: 'ar_MA',
        };
        updateMetaTag('og:locale', localeMap[language] || 'fr_FR', true);
    }, [language]);

    const descriptions = useMemo(
        () => ({
            fr: 'Taxi premium et transfert aéroport Rabat-Salé, chauffeur privé Rabat & Salé, taxi touristique. Mercedes & BMW, disponible 24h/24.',
            en: 'Premium airport taxi Rabat-Salé, private chauffeur in Rabat & Salé, tourist taxi. Mercedes & BMW fleet, 24/7.',
            ar: 'تاكسي مميز ومطار الرباط-سلا، سائق خاص بالرباط وسلا، نقل سياحي. مرسيدس وبي إم دبليو، 24/7.',
        }),
        [],
    );

    const businessDescription =
        language === 'en' ? descriptions.en : language === 'ar' ? descriptions.ar : descriptions.fr;

    const structuredData = useMemo(
        () => ({
            '@context': 'https://schema.org',
            '@graph': [
                {
                    '@type': 'LocalBusiness',
                    '@id': LOCAL_ID,
                    additionalType: 'https://schema.org/TaxiService',
                    name: 'EM Taxi Touristique',
                    alternateName: 'EM Taxi',
                    description: businessDescription,
                    url: SITE,
                    telephone: '+212762728706',
                    email: 'em.taxi.maroc@gmail.com',
                    image: `${SITE}/logo.png`,
                    priceRange: '$$$',
                    address: {
                        '@type': 'PostalAddress',
                        streetAddress: 'Av. Mohammed V, Rue Moreno',
                        addressLocality: 'Rabat',
                        postalCode: '11025',
                        addressRegion: 'Rabat-Salé-Kénitra',
                        addressCountry: 'MA',
                    },
                    geo: {
                        '@type': 'GeoCoordinates',
                        latitude: 34.0515,
                        longitude: -6.7515,
                    },
                    openingHoursSpecification: {
                        '@type': 'OpeningHoursSpecification',
                        dayOfWeek: [
                            'Monday',
                            'Tuesday',
                            'Wednesday',
                            'Thursday',
                            'Friday',
                            'Saturday',
                            'Sunday',
                        ],
                        opens: '00:00',
                        closes: '23:59',
                    },
                    areaServed: [
                        { '@type': 'City', name: 'Rabat', addressCountry: 'MA' },
                        { '@type': 'City', name: 'Salé', addressCountry: 'MA' },
                        {
                            '@type': 'Airport',
                            name: 'Aéroport Rabat-Salé',
                            addressCountry: 'MA',
                            iataCode: 'RBA',
                        },
                    ],
                    serviceType: [
                        'Airport transfer',
                        'Private chauffeur',
                        'Tourist taxi',
                        'Premium transport',
                    ],
                },
                {
                    '@type': 'TaxiService',
                    '@id': TAXI_SERVICE_ID,
                    name:
                        language === 'en'
                            ? 'Rabat-Salé airport transfer & private taxi'
                            : language === 'ar'
                              ? 'نقل مطار الرباط-سلا وتاكسي خاص'
                              : 'Transfert aéroport Rabat-Salé & taxi privé',
                    description: businessDescription,
                    provider: { '@id': LOCAL_ID },
                    areaServed: [
                        { '@type': 'City', name: 'Rabat', addressCountry: 'MA' },
                        { '@type': 'City', name: 'Salé', addressCountry: 'MA' },
                        {
                            '@type': 'Airport',
                            name: 'Aéroport Rabat-Salé',
                            addressCountry: 'MA',
                            iataCode: 'RBA',
                        },
                    ],
                    availableChannel: {
                        '@type': 'ServiceChannel',
                        serviceUrl: `${SITE}/#contact`,
                        servicePhone: '+212762728706',
                    },
                },
            ],
        }),
        [businessDescription, language],
    );

    return (
        <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
    );
}
