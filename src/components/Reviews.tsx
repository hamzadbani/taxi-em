import { useEffect, useRef } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { ExternalLink, MessageCircle } from 'lucide-react';
import clientPhoto1 from '../assets/client-1.jpeg';
import clientPhoto2 from '../assets/client-2.jpeg';
import './Reviews.css';

const GOOGLE_MAPS_PLACE_URL = 'https://www.google.com/maps/place/EM+Taxi+Maroc/@33.7651126,-7.254083,17z/data=!3m1!4b1!4m8!3m7!1s0x4fbf8b6722d78561:0x324129eb691d0fa9!8m2!3d33.7651126!4d-7.254083!9m1!1b1!16s%2Fg%2F11n3wrtqpf?entry=ttu';
const ELFSIGHT_SCRIPT_SRC = 'https://elfsightcdn.com/platform.js';

const Reviews = () => {
  const { t } = useLanguage();
  const scriptLoaded = useRef(false);

  useEffect(() => {
    if (scriptLoaded.current) return;
    try {
      if (document.querySelector(`script[src="${ELFSIGHT_SCRIPT_SRC}"]`)) {
        scriptLoaded.current = true;
        return;
      }
      const script = document.createElement('script');
      script.src = ELFSIGHT_SCRIPT_SRC;
      script.async = true;
      script.onerror = () => { scriptLoaded.current = false; };
      document.head.appendChild(script);
      scriptLoaded.current = true;
    } catch {
      scriptLoaded.current = false;
    }
  }, []);

  return (
    <section className="reviews" id="avis" aria-label={t('reviews.ariaLabel')}>
      <div className="reviews-container">
        <header className="reviews-header">
          <p className="reviews-label">{t('reviews.label')}</p>
          <h2 className="reviews-title">
            {t('reviews.title')} <span className="highlight">{t('reviews.titleHighlight')}</span>
          </h2>
          <p className="reviews-subtitle">{t('reviews.subtitle')}</p>
        </header>

        <div
          className="elfsight-app-672449bc-01f4-41a0-9f2f-09dccff73400"
          data-elfsight-app-lazy
        />

        <section className="reviews-client-photos" aria-label={t('reviews.clientPhotosTitle')}>
          <h3 className="reviews-client-photos-title">{t('reviews.clientPhotosTitle')}</h3>
          <div className="reviews-client-photos-grid">
            <figure className="reviews-client-photo-card">
              <img src={clientPhoto1} alt={t('reviews.photoAlt1')} loading="lazy" />
            </figure>
            <figure className="reviews-client-photo-card">
              <img src={clientPhoto2} alt={t('reviews.photoAlt2')} loading="lazy" />
            </figure>
          </div>
        </section>

        <div className="reviews-cta">
          <a
            href={GOOGLE_MAPS_PLACE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="reviews-btn reviews-btn-primary"
            aria-label={t('reviews.seeOnGoogleA11y')}
          >
            <MessageCircle size={20} aria-hidden="true" />
            {t('reviews.seeOnGoogle')}
          </a>
          <a
            href={GOOGLE_MAPS_PLACE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="reviews-btn reviews-btn-secondary"
            aria-label={t('reviews.writeReviewA11y')}
          >
            <ExternalLink size={18} aria-hidden="true" />
            {t('reviews.writeReview')}
          </a>
        </div>

        <p className="reviews-disclaimer">{t('reviews.disclaimer')}</p>
      </div>
    </section>
  );
};

export default Reviews;
