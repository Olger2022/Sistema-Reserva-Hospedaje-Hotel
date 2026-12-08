"use client";

import React, { createContext, useContext, useState } from "react";
import { dictionaries, type Locale } from "./dictionaries";

interface I18nContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  t: (typeof dictionaries)[Locale];
}

const I18nContext = createContext<I18nContextValue>({
  locale: "es",
  setLocale: () => {},
  t: dictionaries.es,
});

export function I18nProvider({
  children,
  initialLocale = "es",
}: {
  children: React.ReactNode;
  initialLocale?: Locale;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);

  const setLocale = (loc: Locale) => {
    setLocaleState(loc);
    if (typeof document !== "undefined") {
      document.cookie = `hc_locale=${loc}; path=/; max-age=31536000; SameSite=Lax`;
    }
  };

  return (
    <I18nContext.Provider
      value={{
        locale,
        setLocale,
        t: dictionaries[locale] ?? dictionaries.es,
      }}
    >
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
