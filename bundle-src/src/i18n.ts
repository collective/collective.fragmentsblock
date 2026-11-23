/**
 * The editor strings (block add-on contract §1.14). The `en` catalog doubles
 * as the fallback where no i18n instance holds ours, as in a test or an
 * Aurora app that has not collected `locales/`.
 */
import { getI18n } from 'react-i18next';
import de from '../locales/de/common.json';
import en from '../locales/en/common.json';

export const locales = { de, en };

function english(key: string): string {
  const found = key
    .split('.')
    .reduce<unknown>((node, part) => (node as Record<string, unknown> | undefined)?.[part], en);
  return typeof found === 'string' ? found : key;
}

const filledIn = (words: string, values: Record<string, string>): string =>
  words.replace(/\{\{(\w+)\}\}/g, (slot, name) => values[name] ?? slot);

/** `values` fill the `{{name}}` slots as typed: React escapes what it renders. */
export function translate(key: string, values: Record<string, string> = {}): string {
  const fallback = filledIn(english(key), values);
  const options = { ...values, defaultValue: fallback, interpolation: { escapeValue: false } };
  return getI18n()?.t(key, options) ?? fallback;
}
