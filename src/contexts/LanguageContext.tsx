import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import frTranslations from '../locales/fr.json';
import enTranslations from '../locales/en.json';
import arTranslations from '../locales/ar.json';

type Language = 'fr' | 'en' | 'ar';

interface LanguageContextType {
    language: Language;
    setLanguage: (lang: Language) => void;
    t: (key: string) => string;
}

const translations = {
    fr: frTranslations,
    en: enTranslations,
    ar: arTranslations,
};

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

function getStoredLanguage(): Language {
    try {
        const saved = typeof localStorage !== 'undefined' ? localStorage.getItem('language') : null;
        return saved && ['fr', 'en', 'ar'].includes(saved) ? (saved as Language) : 'fr';
    } catch {
        return 'fr';
    }
}

function setStoredLanguage(lang: string): void {
    try {
        if (typeof localStorage !== 'undefined') localStorage.setItem('language', lang);
    } catch {
        // ignore (private mode, quota, disabled)
    }
}

export const LanguageProvider = ({ children }: { children: ReactNode }) => {
    const [language, setLanguageState] = useState<Language>(getStoredLanguage);

    useEffect(() => {
        setStoredLanguage(language);
        document.documentElement.lang = language;
        document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    }, [language]);

    const setLanguage = (lang: Language) => {
        setLanguageState(lang);
    };

    const t = (key: string): string => {
        const keys = key.split('.');
        let value: any = translations[language];

        for (const k of keys) {
            value = value?.[k];
        }

        return value || key;
    };

    return (
        <LanguageContext.Provider value={{ language, setLanguage, t }}>
            {children}
        </LanguageContext.Provider>
    );
};

export const useLanguage = () => {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error('useLanguage must be used within a LanguageProvider');
    }
    return context;
};
