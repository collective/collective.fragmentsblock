import { jsx, jsxs } from "react/jsx-runtime";
import config from "@plone/registry";
import { getI18n } from "react-i18next";
import { getStyleFieldDefinitionsFromRegistry } from "@plone/helpers";
const fragmentsblock$1 = { "fieldset": { "default": "Standard" }, "field": { "fragment": "Fragment", "fragment_hint": "Ein registriertes Design-Fragment, das unverändert ausgegeben wird.", "block_width": "Blockbreite", "background": "Hintergrund" }, "choose_fragment": "— Fragment wählen —", "note": { "none_chosen": "Wählen Sie in den Block-Einstellungen ein Fragment.", "load_failed": "Die Fragmentliste konnte nicht vom Server geladen werden, daher kann dieses Fragment hier nicht angezeigt werden. Laden Sie die Seite neu, um es erneut zu versuchen; die veröffentlichte Seite ist nicht betroffen.", "not_registered": "Das Fragment „{{id}}“ ist nicht registriert — sein Add-on wurde möglicherweise deinstalliert. Die veröffentlichte Seite zeigt hier nichts an." } };
const de = {
  fragmentsblock: fragmentsblock$1
};
const fragmentsblock = { "fieldset": { "default": "Default" }, "field": { "fragment": "Fragment", "fragment_hint": "A registered design fragment, rendered as-is.", "block_width": "Block width", "background": "Background" }, "choose_fragment": "— Choose a fragment —", "note": { "none_chosen": "Choose a fragment in the block settings.", "load_failed": "The fragment list could not be loaded from the server, so this fragment cannot be shown here. Reload the page to try again; the published page is not affected.", "not_registered": "The fragment “{{id}}” is not registered — its add-on may be uninstalled. The published page renders nothing here." } };
const en = {
  fragmentsblock
};
const locales = { de, en };
function english(key) {
  const found = key.split(".").reduce((node, part) => node?.[part], en);
  return typeof found === "string" ? found : key;
}
const filledIn = (words, values) => words.replace(/\{\{(\w+)\}\}/g, (slot, name) => values[name] ?? slot);
function translate(key, values = {}) {
  const fallback = filledIn(english(key), values);
  const options = { ...values, defaultValue: fallback, interpolation: { escapeValue: false } };
  return getI18n()?.t(key, options) ?? fallback;
}
const FRAGMENT_UTILITY_TYPE = "collective.fragmentsblock.fragment";
const FRAGMENT_ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]*$/;
function registerFragment(config2, record) {
  if (!record?.id || !record.title || typeof record.html !== "string") {
    throw new Error(
      "registerFragment: a fragment record needs id, title and html"
    );
  }
  if (!FRAGMENT_ID_RE.test(record.id)) {
    throw new Error(
      `registerFragment: ${JSON.stringify(record.id)} is not a valid fragment id (must match /^[A-Za-z0-9][A-Za-z0-9_-]*$/, because the server resolves it to a filename)`
    );
  }
  config2.registerUtility({
    type: FRAGMENT_UTILITY_TYPE,
    name: record.id,
    method: record
  });
}
function asRecord(utility) {
  const record = utility?.method;
  if (!record || typeof record.html !== "string" || !record.title) return null;
  if (typeof record.id !== "string" || !FRAGMENT_ID_RE.test(record.id)) {
    console.warn(
      "collective.fragmentsblock: ignoring a fragment record with an invalid id:",
      record?.id
    );
    return null;
  }
  return record;
}
function getFragment(config2, id) {
  if (typeof id !== "string" || !id) return null;
  return asRecord(config2.getUtility({ type: FRAGMENT_UTILITY_TYPE, name: id }));
}
function listFragments(config2) {
  return config2.getUtilities({ type: FRAGMENT_UTILITY_TYPE }).map(asRecord).filter((record) => record !== null).sort((a, b) => a.title.localeCompare(b.title));
}
const TOKEN = /\$\{([A-Za-z_][A-Za-z0-9_]*)\}/g;
function escapeHtml(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
}
function coerce(value) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "boolean") return value ? "true" : "false";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  return "";
}
function renderFragmentHtml(record, variables) {
  const values = variables && typeof variables === "object" ? variables : {};
  return record.html.replace(
    TOKEN,
    (_match, name) => (
      // hasOwn, not `values[name]`: a token named like an Object.prototype
      // member (${toString}, ${constructor}) would otherwise resolve to the
      // inherited member here and to nothing on the server.
      Object.hasOwn(values, name) ? escapeHtml(coerce(values[name])) : ""
    )
  );
}
const FRAGMENTS_SERVICE = "@fragments";
async function loadFragments(config2, fetchImpl = (input, init) => fetch(input, init)) {
  const base = (config2.settings?.apiPath ?? "").replace(/\/+$/, "");
  const response = await fetchImpl(`${base}/${FRAGMENTS_SERVICE}`, {
    headers: { Accept: "application/json" },
    credentials: "same-origin"
  });
  if (!response.ok) {
    throw new Error(`${FRAGMENTS_SERVICE} answered ${response.status}`);
  }
  const body = await response.json();
  const items = Array.isArray(body?.items) ? body.items : [];
  const registered = [];
  for (const item of items) {
    try {
      registerFragment(config2, item);
      registered.push(item);
    } catch (error) {
      console.warn(
        "collective.fragmentsblock: dropping a fragment the server sent:",
        error
      );
    }
  }
  return registered;
}
let loadError = null;
function setFragmentsLoadError(error) {
  loadError = error;
}
function getFragmentsLoadError() {
  return loadError;
}
const FragmentBlockView = ({ data }) => {
  const record = getFragment(config, data.fragment);
  if (!record) {
    return /* @__PURE__ */ jsx("div", { className: "block-fragment block-fragment-unresolved" });
  }
  return /* @__PURE__ */ jsx(
    "div",
    {
      className: "block-fragment",
      "data-block-summary": record.title,
      dangerouslySetInnerHTML: {
        __html: renderFragmentHtml(record, data.variables)
      }
    }
  );
};
const Placeholder = ({ note }) => /* @__PURE__ */ jsx("div", { className: "block-fragment block-fragment-placeholder", children: /* @__PURE__ */ jsx("p", { className: "fragment-note", children: note }) });
const FragmentBlockEdit = (props) => {
  const { data } = props;
  if (!data.fragment) {
    return /* @__PURE__ */ jsx(Placeholder, { note: translate("fragmentsblock.note.none_chosen") });
  }
  if (!getFragment(config, data.fragment)) {
    const note = getFragmentsLoadError() ? translate("fragmentsblock.note.load_failed") : translate("fragmentsblock.note.not_registered", {
      id: String(data.fragment)
    });
    return /* @__PURE__ */ jsx(Placeholder, { note });
  }
  return /* @__PURE__ */ jsx(FragmentBlockView, { ...props, isEditMode: true });
};
const FragmentIcon = (props) => /* @__PURE__ */ jsxs(
  "svg",
  {
    xmlns: "http://www.w3.org/2000/svg",
    width: "24",
    height: "24",
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    strokeLinecap: "round",
    strokeLinejoin: "round",
    ...props,
    children: [
      /* @__PURE__ */ jsx("rect", { width: "14", height: "14", x: "8", y: "8", rx: "2", ry: "2" }),
      /* @__PURE__ */ jsx("path", { d: "M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" })
    ]
  }
);
const blockWidthField = () => ({
  title: translate("fragmentsblock.field.block_width"),
  widget: "width",
  // The width nodes already render at when they carry none, so adding the
  // control leaves every existing fragment block exactly where it was.
  default: "default",
  styleField: true
});
const BACKGROUND_FIELD_NAME = "backgroundColor";
function backgroundField(data) {
  const definitions = getStyleFieldDefinitionsFromRegistry(
    BACKGROUND_FIELD_NAME,
    // A definition factory MAY vary its palette by block; pass the block's
    // own data so one that does sees this block rather than a blank.
    { data, blockType: "fragment", fieldName: BACKGROUND_FIELD_NAME }
  );
  const choices = definitions.filter((definition) => typeof definition?.name === "string").map((definition) => [definition.name, definition.label || definition.name]);
  if (!choices.length) return null;
  return {
    title: translate("fragmentsblock.field.background"),
    choices,
    // Only the conventional neutral slot may be a default; anything else
    // would paint every fragment block ever inserted. A palette without
    // one gets no default at all — an unresolvable value contributes no
    // style, which is the same "unpainted" the neutral slot means.
    ...choices.some(([name]) => name === "none") ? { default: "none" } : {},
    styleField: true
  };
}
function FragmentSchema(args) {
  const fields = ["fragment", "blockWidth"];
  const properties = {
    fragment: {
      title: translate("fragmentsblock.field.fragment"),
      description: translate("fragmentsblock.field.fragment_hint"),
      // The leading empty choice keeps the select honest: a select
      // whose options all name a fragment would show the first one as
      // chosen while the block still stores nothing.
      choices: [
        ["", translate("fragmentsblock.choose_fragment")],
        ...listFragments(config).map((record) => [
          record.id,
          record.title
        ])
      ]
    },
    blockWidth: blockWidthField()
  };
  const background = backgroundField(args?.data ?? {});
  if (background) {
    fields.push(BACKGROUND_FIELD_NAME);
    properties[BACKGROUND_FIELD_NAME] = background;
  }
  return {
    title: "Fragment",
    fieldsets: [
      {
        id: "default",
        title: translate("fragmentsblock.fieldset.default"),
        fields
      }
    ],
    properties,
    required: ["fragment"]
  };
}
const FragmentBlockInfo = {
  id: "fragment",
  title: "Fragment",
  edit: FragmentBlockEdit,
  view: FragmentBlockView,
  blockSchema: FragmentSchema,
  icon: FragmentIcon,
  category: "fragment"
};
async function install(config2) {
  config2.blocks.blocksConfig.fragment = FragmentBlockInfo;
  try {
    await loadFragments(config2);
    setFragmentsLoadError(null);
  } catch (error) {
    console.warn(
      "collective.fragmentsblock: the fragment list could not be loaded; the picker stays empty:",
      error
    );
    setFragmentsLoadError(error);
  }
  return config2;
}
export {
  FRAGMENTS_SERVICE,
  FRAGMENT_UTILITY_TYPE,
  install as default,
  getFragment,
  getFragmentsLoadError,
  listFragments,
  loadFragments,
  locales,
  registerFragment,
  renderFragmentHtml
};
//# sourceMappingURL=fragment-block.js.map
