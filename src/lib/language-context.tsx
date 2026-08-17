import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { Language, getTranslation } from "./i18n";

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(() => {
    // Try to get from localStorage
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("ciuon-language");
      return (saved as Language) || "en";
    }
    return "en";
  });

  useEffect(() => {
    // Save to localStorage when language changes
    if (typeof window !== "undefined") {
      localStorage.setItem("ciuon-language", language);
      // Update document language attribute for accessibility
      document.documentElement.lang = language === "zh" ? "zh-Hans" : "en";
    }
  }, [language]);

  const setLanguage = (lang: Language) => {
    setLanguageState(lang);
  };

  const t = (key: string) => {
    return getTranslation(language, key);
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return context;
}
