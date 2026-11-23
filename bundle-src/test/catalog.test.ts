/**
 * The words the sidebar form shows come from the catalog in `locales/`, and
 * German holds every one English does. `eslint.config.js` covers the words
 * written in JSX; this covers the schema's, which no lint rule can see.
 */
import { afterEach, describe, expect, it } from 'vitest';
import config from '@plone/registry';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import FragmentBlockEdit from '../src/FragmentBlockEdit';
import { locales } from '../src/i18n';
import { FragmentSchema } from '../src/schema';
import { editorIn } from './i18n';

afterEach(() => {
  editorIn('en');
  (config as any)._utilities.styleFieldDefinition = {};
});

type Catalog = Record<string, unknown>;

const entryIn = (catalog: Catalog, key: string): unknown =>
  key.split('.').reduce<unknown>((node, part) => (node as Catalog | undefined)?.[part], catalog);

/** The dotted keys of a nested catalog: `{ a: { b: 'x' } }` gives `['a.b']`. */
const keysOf = (catalog: Catalog, prefix = ''): string[] =>
  Object.entries(catalog).flatMap(([name, value]) =>
    typeof value === 'string' ? [prefix + name] : keysOf(value as Catalog, `${prefix}${name}.`),
  );

/**
 * Every word a fieldset or field shows: titles, hints, placeholders and the
 * labels of choices (`[value, label]`). The background choices are the
 * host's palette, not ours, so they stay out. The schema's own `title` is
 * the block's name, not a form word.
 */
function formWords(form: ReturnType<typeof FragmentSchema>): string[] {
  const properties = Object.entries(form.properties as Record<string, any>);
  return [
    ...form.fieldsets.map((fieldset) => fieldset.title),
    ...properties.flatMap(([name, property]) => [
      property.title,
      property.description,
      property.placeholder,
      ...(name === 'backgroundColor' ? [] : property.choices ?? []).map(
        ([, label]: [string, string]) => label,
      ),
    ]),
  ].filter((word) => word !== undefined);
}

describe('the catalog', () => {
  // i18next's `cimode` answers every lookup with its key, so a word that
  // comes back as anything else never went through `translate()`.
  it('holds a German and an English entry for every word the form shows', () => {
    editorIn('cimode');
    (config as any).registerUtility({
      type: 'styleFieldDefinition',
      name: 'backgroundColor',
      method: () => [{ name: 'none', label: 'None', style: {} }],
    });
    const words = formWords(FragmentSchema());
    // A walk that found no words would pass the two checks below.
    expect(words.length).toBeGreaterThan(5);
    expect(words.filter((word) => !word.startsWith('fragmentsblock.'))).toEqual([]);
    for (const catalog of [locales.de, locales.en]) {
      expect(words.filter((key) => typeof entryIn(catalog, key) !== 'string')).toEqual([]);
    }
  });

  // The canvas notes are no schema words; parity keeps every word they use
  // German as soon as it is English.
  it('holds the same words in German and English', () => {
    expect(keysOf(locales.de).sort()).toEqual(keysOf(locales.en).sort());
  });

  it('shows the canvas note in the editor’s language', () => {
    editorIn('de');
    const note = renderToStaticMarkup(createElement(FragmentBlockEdit, { data: {} } as any));
    expect(note).toContain(locales.de.fragmentsblock.note.none_chosen);
  });
});
