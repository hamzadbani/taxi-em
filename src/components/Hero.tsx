import { useEffect, useState, useRef, useMemo } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { onInPageHashClick } from '../lib/scroll-in-root';
import './Hero.css';

import heroVideoUrl from '../assets/car.webm';

const PHONE_TEL = 'tel:+212762728706';
const WHATSAPP_NUMBER = '212762728706';

const Hero = () => {
    const { t } = useLanguage();
    const [isLoaded, setIsLoaded] = useState(false);
    const [videoReady, setVideoReady] = useState(false);
    const videoRef = useRef<HTMLVideoElement>(null);

    const whatsappHref = useMemo(() => {
        const text = encodeURIComponent(t('hero.whatsappMessage'));
        return `https://wa.me/${WHATSAPP_NUMBER}?text=${text}`;
    }, [t]);

    useEffect(() => {
        const t1 = setTimeout(() => setIsLoaded(true), 100);
        return () => clearTimeout(t1);
    }, []);

    useEffect(() => {
        if (!videoRef.current) return;
        const el = videoRef.current;
        const obs = new IntersectionObserver(
            ([e]) => {
                if (e?.isIntersecting && !videoReady) setVideoReady(true);
            },
            { rootMargin: '50px' },
        );
        obs.observe(el);
        return () => obs.disconnect();
    }, [videoReady]);

    useEffect(() => {
        if (!videoReady || !videoRef.current) return;
        const el = videoRef.current;
        el.load();
        const p = el.play();
        if (p?.catch) p.catch(() => {});
    }, [videoReady]);

    const videoAria =
        t('hero.subtitle') +
        ' — ' +
        t('hero.title') +
        ' ' +
        t('hero.titleLine2');

    return (
        <section className="hero" id="accueil" aria-label="Section principale - EM Taxi Touristique">
            <video
                ref={videoRef}
                className="hero-video"
                autoPlay
                loop
                muted
                playsInline
                preload="none"
                poster="/logo.png"
                width={1920}
                height={1080}
                aria-label={videoAria}
            >
                {videoReady && (
                    <>
                        <source src={heroVideoUrl} type="video/webm" />
                        <source src="/car.mp4" type="video/mp4" />
                    </>
                )}
                Votre navigateur ne supporte pas la vidéo.
            </video>

            <div className="hero-overlay" aria-hidden="true"></div>

            <div className={`hero-content ${isLoaded ? 'hero-content-loaded' : ''}`}>
                <header className="hero-text">
                    <p className="hero-subtitle">{t('hero.subtitle')}</p>
                    <h1 className="hero-title">
                        {t('hero.title')}
                        <br className="hero-title-br" />
                        {t('hero.titleLine2')}
                    </h1>
                    <p className="hero-trust-line">{t('hero.trustLine')}</p>
                    <p className="hero-internal-nav">
                        <a href="#service-airport" onClick={onInPageHashClick} className="hero-internal-link">
                            {t('hero.airportAnchor')}
                        </a>
                        <span className="hero-internal-sep" aria-hidden="true">
                            ·
                        </span>
                        <a href="#avis" onClick={onInPageHashClick} className="hero-internal-link">
                            {t('reviews.title')} {t('reviews.titleHighlight')}
                        </a>
                    </p>
                </header>

                <div className="hero-right">
                    <div className="hero-cta">
                        <a href="#contact" onClick={onInPageHashClick} className="btn-reserve" aria-label={`${t('hero.cta')} - EM Taxi`}>
                            {t('hero.cta')}
                        </a>
                        <a
                            href={whatsappHref}
                            className="btn-whatsapp"
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${t('hero.ctaWhatsapp')} — EM Taxi Rabat-Salé`}
                        >
                            {t('hero.ctaWhatsapp')}
                        </a>
                        <a href={PHONE_TEL} className="btn-call" aria-label={`${t('hero.ctaCall')} +212 7 62 72 87 06`}>
                            {t('hero.ctaCall')}
                        </a>
                        <a href="#tarifs" onClick={onInPageHashClick} className="hero-cta-secondary">
                            {t('hero.ctaPricing')}
                        </a>
                    </div>
                </div>
            </div>
        </section>
    );
};

export default Hero;
