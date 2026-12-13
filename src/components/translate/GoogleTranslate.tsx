"use client"

import React, { useEffect, useState } from 'react';
import Script from 'next/script';
import { Languages } from 'lucide-react';

declare global {
    interface Window {
        google?: {
            translate?: {
                TranslateElement?: new (
                    options: {
                        pageLanguage: string;
                        includedLanguages: string;
                        autoDisplay?: boolean;
                    },
                    elementId: string
                ) => void;
            };
        };
        googleTranslateElementInit?: () => void;
    }
}

function getCurrentLanguage(): 'en' | 'mr' {
    if (typeof document === 'undefined') return 'en';
    const match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]*)/);
    if (match && decodeURIComponent(match[1]).endsWith('/mr')) {
        return 'mr';
    }
    return 'en';
}

function setGoogleTranslateCookie(lang: 'en' | 'mr') {
    if (typeof document === 'undefined') return;
    const hostname = window.location.hostname;

    if (lang === 'en') {
        document.cookie = 'googtrans=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
        document.cookie = `googtrans=; path=/; domain=${hostname}; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
        document.cookie = `googtrans=; path=/; domain=.${hostname}; expires=Thu, 01 Jan 1970 00:00:00 GMT`;
    } else {
        const value = `/en/${lang}`;
        document.cookie = `googtrans=${value}; path=/`;
        if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
            document.cookie = `googtrans=${value}; path=/; domain=${hostname}`;
        }
    }
}

export function GoogleTranslateScript() {
    useEffect(() => {
        window.googleTranslateElementInit = () => {
            if (window.google?.translate?.TranslateElement) {
                new window.google.translate.TranslateElement(
                    {
                        pageLanguage: 'en',
                        includedLanguages: 'en,mr',
                        autoDisplay: false,
                    },
                    'google_translate_element'
                );
            }
        };
    }, []);

    return (
        <>
            <div id="google_translate_element" className="hidden" aria-hidden="true" />
            <Script
                src="https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit"
                strategy="afterInteractive"
            />
        </>
    );
}

export function LanguageToggle() {
    const [lang, setLang] = useState<'en' | 'mr'>('en');

    useEffect(() => {
        setLang(getCurrentLanguage());
    }, []);

    const toggleLanguage = () => {
        const nextLang: 'en' | 'mr' = lang === 'en' ? 'mr' : 'en';
        setLang(nextLang);
        setGoogleTranslateCookie(nextLang);

        const combo = document.querySelector<HTMLSelectElement>('.goog-te-combo');
        if (combo) {
            combo.value = nextLang;
            combo.dispatchEvent(new Event('change'));
            if (nextLang === 'en') {
                // Reload briefly if Google Translate banner/nodes remain mutated
                setTimeout(() => {
                    window.location.reload();
                }, 150);
            }
        } else {
            window.location.reload();
        }
    };

    return (
        <button
            type="button"
            onClick={toggleLanguage}
            translate="no"
            title={lang === 'en' ? 'Translate to Marathi (मराठी)' : 'Switch to English'}
            aria-label={lang === 'en' ? 'Switch language to Marathi' : 'Switch language to English'}
            className="notranslate inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors shrink-0"
        >
            <Languages className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>{lang === 'en' ? 'मराठी' : 'EN'}</span>
        </button>
    );
}
