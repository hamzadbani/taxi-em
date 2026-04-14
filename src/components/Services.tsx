import { Plane, Briefcase, PartyPopper, Clock } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { onInPageHashClick } from '../lib/scroll-in-root';
import aeroportImg from '../assets/driver-Aéroport.jpg';
import professionnelImg from '../assets/driver-Professionnel-Entreprise.jpg';
import evenementsImg from '../assets/driver-Événements-Occasions Spéciales.jpg';
import serviceDemandeImg from '../assets/driver-Service-à-la-Demande.jpg';
import './Services.css';

type ServiceSlug = 'airport' | 'business' | 'events' | 'ondemand';

const Services = () => {
    const { t } = useLanguage();

    const services: {
        id: number;
        slug: ServiceSlug;
        icon: typeof Plane;
        title: string;
        description: string;
        image: string;
    }[] = [
        {
            id: 1,
            slug: 'airport',
            icon: Plane,
            title: t('services.airport.title'),
            description: t('services.airport.description'),
            image: aeroportImg,
        },
        {
            id: 2,
            slug: 'business',
            icon: Briefcase,
            title: t('services.business.title'),
            description: t('services.business.description'),
            image: professionnelImg,
        },
        {
            id: 3,
            slug: 'events',
            icon: PartyPopper,
            title: t('services.events.title'),
            description: t('services.events.description'),
            image: evenementsImg,
        },
        {
            id: 4,
            slug: 'ondemand',
            icon: Clock,
            title: t('services.onDemand.title'),
            description: t('services.onDemand.description'),
            image: serviceDemandeImg,
        },
    ];

    const imageAlt = (slug: ServiceSlug, title: string) =>
        slug === 'airport' ? t('services.airport.imageAlt') : `${title} ${t('services.imageAltSuffix')}`;

    return (
        <section className="services" id="services" aria-label="Nos services de transport premium">
            <div className="services-container">
                <header className="services-header">
                    <p className="services-label">{t('services.label')}</p>
                    <h2 className="services-title">
                        {t('services.title')} <span className="highlight">{t('services.titleHighlight')}</span>
                    </h2>
                    <p className="services-subtitle">{t('services.subtitle')}</p>
                    <p className="services-airport-pitch">
                        <a href="#service-airport" onClick={onInPageHashClick} className="services-airport-pitch-link">
                            {t('services.airport.title')}
                        </a>
                        {' — '}
                        <a href="#contact" onClick={onInPageHashClick} className="services-airport-pitch-link">
                            {t('services.airport.cta')}
                        </a>
                    </p>
                </header>

                <div className="services-grid">
                    {services.map((service) => {
                        const IconComponent = service.icon;
                        const isAirport = service.slug === 'airport';
                        return (
                            <div
                                key={service.id}
                                id={`service-${service.slug}`}
                                className={`service-card ${isAirport ? 'service-card-featured' : ''}`}
                            >
                                <div className="service-card-bg">
                                    <img
                                        src={service.image}
                                        alt={imageAlt(service.slug, service.title)}
                                        loading="lazy"
                                        decoding="async"
                                        width="800"
                                        height="600"
                                        sizes="(max-width: 968px) 100vw, 50vw"
                                    />
                                    <div className="service-card-overlay"></div>
                                </div>

                                <div className="service-card-content">
                                    <div className="service-icon">
                                        <IconComponent size={24} />
                                    </div>
                                    {isAirport && (
                                        <span className="service-airport-badge">{t('services.airport.badge')}</span>
                                    )}
                                    <h3 className="service-title">{service.title}</h3>
                                    <p className="service-description">{service.description}</p>
                                    {isAirport && (
                                        <div className="service-airport-actions">
                                            <a href="#contact" onClick={onInPageHashClick} className="service-airport-cta">
                                                {t('services.airport.cta')}
                                            </a>
                                            <a href="#tarifs" onClick={onInPageHashClick} className="service-airport-cta-secondary">
                                                {t('services.airport.ctaSecondary')}
                                            </a>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
};

export default Services;
