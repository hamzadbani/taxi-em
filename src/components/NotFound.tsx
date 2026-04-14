import type { MouseEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { scrollToSectionIdAfterNavigation } from '../lib/scroll-in-root';
import './NotFound.css';

const NotFound = () => {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const goHomeHash =
    (hash: string, sectionId: string) =>
    (e: MouseEvent<HTMLAnchorElement>) => {
      e.preventDefault();
      navigate('/');
      scrollToSectionIdAfterNavigation(sectionId, hash);
    };

  return (
    <main className="not-found" role="main">
      <div className="not-found-container">
        <div className="not-found-code" aria-hidden="true">404</div>
        <h1 className="not-found-title">{t('notFound.title')}</h1>
        <p className="not-found-description">{t('notFound.description')}</p>
        <nav className="not-found-nav" aria-label="Liens utiles">
          <Link to="/" className="not-found-btn not-found-btn-primary">
            {t('notFound.home')}
          </Link>
          <Link to="/#services" className="not-found-btn not-found-btn-secondary" onClick={goHomeHash('#services', 'services')}>
            {t('notFound.services')}
          </Link>
          <Link to="/#contact" className="not-found-btn not-found-btn-secondary" onClick={goHomeHash('#contact', 'contact')}>
            {t('notFound.contact')}
          </Link>
        </nav>
        <p className="not-found-help">
          {t('notFound.helpBefore')}
          <Link to="/#contact" className="not-found-help-link" onClick={goHomeHash('#contact', 'contact')}>{t('notFound.reportLink')}</Link>
          {t('notFound.helpAfter')}
        </p>
      </div>
    </main>
  );
};

export default NotFound;
