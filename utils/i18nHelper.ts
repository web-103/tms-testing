// src/utils/i18nHelper.ts
import fs from "fs";
import path from "path";

type LocaleMessage = {
  page: string;
  context: string;
  message_type: string;
  message_english: string;
  message: string;
};

type LocaleMessages = Record<string, LocaleMessage>;

const defaultLang = "en";
const loadedLocales: Record<string, LocaleMessages> = {};

export const loadLocale = (lang: string): LocaleMessages => {
  const language = lang.split("-")[0].toLowerCase();

  // Return cached if available
  if (loadedLocales[language]) {
    return loadedLocales[language];
  }

  try {
    const filePath = path.join(__dirname, "../locales", `${language}.json`);
    const fileContent = fs.readFileSync(filePath, "utf-8");
    const parsed = JSON.parse(fileContent);

    // Validate structure
    if (typeof parsed !== "object" || parsed === null) {
      throw new Error("Invalid locale file structure");
    }

    // Cache and return
    loadedLocales[language] = parsed;
    return parsed;
  } catch (error) {
    console.error(`Error loading locale ${language}:`, error);

    // Fallback to English if different from requested language
    if (language !== defaultLang) {
      return loadLocale(defaultLang);
    }

    // Ultimate fallback
    return {};
  }
};

export const getMessage = (key: string, lang = defaultLang): string => {
  const messages = loadLocale(lang);
  return messages[key]?.message || key;
};

export const getFullMessage = (
  key: string,
  lang = defaultLang
): LocaleMessage => {
  const messages = loadLocale(lang);

  // Fallback message structure
  const fallbackMessage: LocaleMessage = {
    page: "Global",
    context: "Missing translation",
    message_type: "error",
    message_english: key,
    message: key,
  };

  return messages[key] || fallbackMessage;
};
