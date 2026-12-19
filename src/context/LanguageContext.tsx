import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  SupportedLanguage,
  SUPPORTED_LANGUAGES,
  LanguageOption,
  TranslationDictionary,
  translations,
  detectInitialLanguage,
} from '../i18n/translations';

interface LanguageContextType {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: TranslationDictionary;
  availableLanguages: LanguageOption[];
  currentLanguageOption: LanguageOption;
  translateGenre: (genreKeyOrName: string) => string;
  translateCountry: (countryKeyOrName: string) => string;
  translateType: (typeKeyOrName: string) => string;
  translateStatus: (statusKeyOrName: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<SupportedLanguage>(() => detectInitialLanguage());

  useEffect(() => {
    try {
      document.documentElement.lang = language;
    } catch {
      // ignore
    }
  }, [language]);

  const setLanguage = (lang: SupportedLanguage) => {
    setLanguageState(lang);
    try {
      localStorage.setItem('blsub_user_lang', lang);
      localStorage.setItem('phimbl_user_lang', lang);
      document.documentElement.lang = lang;
    } catch {
      // ignore
    }
  };

  const t = translations[language] || translations.vi;
  const currentLanguageOption =
    SUPPORTED_LANGUAGES.find((l) => l.code === language) || SUPPORTED_LANGUAGES[0];

  const translateGenre = (genreKeyOrName: string): string => {
    if (!genreKeyOrName) return t.card.updating;
    const clean = genreKeyOrName.trim().toLowerCase();
    
    // Direct key match
    if (t.genres[clean]) return t.genres[clean];

    // Slug / partial match
    for (const [key, val] of Object.entries(t.genres)) {
      const viVal = (translations.vi.genres as Record<string, string>)[key]?.toLowerCase() || '';
      if (clean.includes(key) || (viVal && clean.includes(viVal))) {
        return String(val);
      }
    }

    return genreKeyOrName;
  };

  const translateCountry = (countryKeyOrName: string): string => {
    if (!countryKeyOrName) return t.card.updating;
    const clean = countryKeyOrName.trim().toLowerCase();

    if (clean.includes('thái') || clean.includes('thai')) return t.countries['thai-lan'] || 'Thailand';
    if (clean.includes('hàn') || clean.includes('korea')) return t.countries['han-quoc'] || 'South Korea';
    if (clean.includes('trung') || clean.includes('china')) return t.countries['trung-quoc'] || 'China';
    if (clean.includes('nhật') || clean.includes('japan')) return t.countries['nhat-ban'] || 'Japan';
    if (clean.includes('đài') || clean.includes('taiwan')) return t.countries['dai-loan'] || 'Taiwan';
    if (clean.includes('việt') || clean.includes('vietnam')) return t.countries['viet-nam'] || 'Vietnam';
    if (clean.includes('âu') || clean.includes('mỹ') || clean.includes('us')) return t.countries['au-my'] || 'Western';
    if (clean.includes('hồng') || clean.includes('hong')) return t.countries['hong-kong'] || 'Hong Kong';
    if (clean.includes('ấn') || clean.includes('india')) return t.countries['an-do'] || 'India';
    if (clean.includes('philip')) return t.countries['philippines'] || 'Philippines';
    if (clean.includes('khác') || clean.includes('other')) return t.countries['quoc-gia-khac'] || 'Other Countries';

    for (const [key, val] of Object.entries(t.countries)) {
      if (clean === key) return String(val);
    }

    return countryKeyOrName;
  };

  const translateType = (typeKeyOrName: string): string => {
    if (!typeKeyOrName) return t.types['phim-bo'];
    const clean = typeKeyOrName.trim().toLowerCase();

    if (clean.includes('lẻ') || clean.includes('movie') || clean.includes('film')) return t.types['phim-le'];
    if (clean.includes('ai') || clean.includes('bot')) return t.types['phim-ai'];
    if (clean.includes('show') || clean.includes('tv')) return t.types['tv-shows'];
    if (clean.includes('hoạt hình') || clean.includes('anime')) return t.types['hoat-hinh'];
    return t.types['phim-bo'];
  };

  const translateStatus = (statusKeyOrName: string): string => {
    if (!statusKeyOrName) return t.card.updating;
    const clean = statusKeyOrName.trim().toLowerCase();

    if (clean.includes('hoàn') || clean.includes('full') || clean.includes('end') || clean.includes('complete')) {
      return t.card.completed;
    }
    if (clean.includes('chiếu') || clean.includes('ongoing') || clean.includes('air')) {
      return t.card.onAir;
    }
    return t.card.updating;
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t,
        availableLanguages: SUPPORTED_LANGUAGES,
        currentLanguageOption,
        translateGenre,
        translateCountry,
        translateType,
        translateStatus,
      }}
    >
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
