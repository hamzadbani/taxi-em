import { useState, useCallback } from 'react';
import { Twitter, Facebook, Linkedin, MessageCircle, Mail, Copy, Send } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import './ShareButtons.css';

const SHARE_TEXT = 'EM Taxi - Chauffeur Privé & Transport Premium Maroc';

/** Telegram: use Send (paper plane) from lucide to avoid Safari SVG path parsing errors with custom path. */
function TelegramIcon({ size = 20 }: { size?: number }) {
    return <Send size={size} aria-hidden="true" />;
}

export default function ShareButtons({ className = '' }: { className?: string }) {
    const { t } = useLanguage();
    const [copied, setCopied] = useState(false);

    const shareUrl = typeof window !== 'undefined' ? window.location.href : 'https://em-taxi.com/';
    const shareText = SHARE_TEXT;

    const handleCopyLink = useCallback(async () => {
        try {
            await navigator.clipboard.writeText(shareUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            // fallback: open prompt or do nothing
        }
    }, [shareUrl]);

    const links = [
        { Icon: Twitter, href: `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`, labelKey: 'shareTwitter' },
        { Icon: Facebook, href: `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`, labelKey: 'shareFacebook' },
        { Icon: Linkedin, href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`, labelKey: 'shareLinkedIn' },
        { Icon: MessageCircle, href: `https://wa.me/?text=${encodeURIComponent(shareText + ' ' + shareUrl)}`, labelKey: 'shareWhatsApp' },
        { Icon: TelegramIcon, href: `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`, labelKey: 'shareTelegram' },
        { Icon: Mail, href: `mailto:?subject=${encodeURIComponent(shareText)}&body=${encodeURIComponent(shareText + '\n' + shareUrl)}`, labelKey: 'shareEmail' },
    ];

    return (
        <div className={`share-buttons ${className}`.trim()}>
            {links.map((item) => {
                const { Icon, href, labelKey } = item;
                return (
                    <a
                        key={labelKey}
                        href={href}
                        className="share-btn"
                        aria-label={t(`footer.${labelKey}`)}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <Icon size={20} />
                    </a>
                );
            })}
            <button
                type="button"
                className="share-btn share-btn-copy"
                onClick={handleCopyLink}
                aria-label={t('footer.shareCopyLink')}
                title={copied ? t('footer.shareCopied') : t('footer.shareCopyLink')}
            >
                {copied ? (
                    <span className="share-copied-text">{t('footer.shareCopied')}</span>
                ) : (
                    <Copy size={20} />
                )}
            </button>
        </div>
    );
}
