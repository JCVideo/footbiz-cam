import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import english from './english.json';

export type Language = 'fr' | 'en';
const catalog: Record<string, string> = english;
const fragments = Object.entries(catalog).filter(([fr, en]) => fr !== en && fr.length >= 4).sort((a, b) => b[0].length - a[0].length);

export function translate(text: string, language: Language): string {
  if (language === 'fr') return text;
  const trimmed = text.trim();
  if (catalog[trimmed]) return text.replace(trimmed, catalog[trimmed]);
  // Dynamic labels reuse catalogued phrases; never change numeric values or stored data.
  let remaining = text;
  const parts: string[] = [];
  while (remaining) {
    let found: [string, string] | undefined;
    let position = remaining.length;
    for (const entry of fragments) {
      const index = remaining.indexOf(entry[0]);
      if (index >= 0 && index < position && (index === 0 || !/[\p{L}]/u.test(remaining[index - 1] ?? '')) && !/[\p{L}]/u.test(remaining[index + entry[0].length] ?? '')) {
        found = entry; position = index;
      }
    }
    if (!found) { parts.push(remaining); break; }
    parts.push(remaining.slice(0, position), found[1]);
    remaining = remaining.slice(position + found[0].length);
  }
  return parts.join('');
}

export function localizeValue<T>(value: T, t: (text: string) => string): T {
  if (typeof value === 'string') return t(value) as T;
  if (Array.isArray(value)) return value.map(item => localizeValue(item, t)) as T;
  return value;
}

const LanguageContext = createContext({ language: 'fr' as Language, setLanguage: (_language: Language) => {}, t: (text: string) => text });
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguage] = useState<Language>('fr');
  useEffect(() => {
    try { if (localStorage.getItem('footbiz-language') === 'en') setLanguage('en'); } catch { /* Language still works without storage. */ }
  }, []);
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  function change(next: Language) {
    setLanguage(next);
    try { localStorage.setItem('footbiz-language', next); } catch { /* Optional preference only. */ }
  }
  return <LanguageContext.Provider value={{ language, setLanguage: change, t: text => translate(text, language) }}>{children}</LanguageContext.Provider>;
}
export function useLanguage() { return useContext(LanguageContext); }
export function LanguageSwitcher() {
  const { language, setLanguage } = useLanguage();
  return <div className="language-switcher" role="group" aria-label={language === 'fr' ? 'Langue de l’application' : 'Application language'}><button type="button" lang="fr" aria-pressed={language === 'fr'} onClick={() => setLanguage('fr')}>FR<span className="sr-only"> — Français</span></button><button type="button" lang="en" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>EN<span className="sr-only"> — English</span></button></div>;
}