import config from '@plone/registry';
import type { BlockEditProps } from './types';
import { translate } from './i18n';
import FragmentBlockView from './FragmentBlockView';
import { getFragment, getFragmentsLoadError } from './fragments';

// The note is looked up before the JSX: the lint rule for literal words
// flags the key string of a `translate()` call written inside JSX here.
const Placeholder = ({ note }: { note: string }) => (
  <div className="block-fragment block-fragment-placeholder">
    <p className="fragment-note">{note}</p>
  </div>
);

// The picker itself is the sidebar's schema-driven Choice field; the edit
// surface only mirrors the public rendering, plus honest placeholders for
// the two editor-facing gaps the public page hides (nothing chosen yet, or
// the chosen fragment's provider is no longer installed).
const FragmentBlockEdit = (props: BlockEditProps) => {
  const { data } = props;
  if (!data.fragment) {
    return <Placeholder note={translate('fragmentsblock.note.none_chosen')} />;
  }
  if (!getFragment(config as any, data.fragment)) {
    const note = getFragmentsLoadError()
      ? translate('fragmentsblock.note.load_failed')
      : translate('fragmentsblock.note.not_registered', {
          id: String(data.fragment),
        });
    return <Placeholder note={note} />;
  }
  return <FragmentBlockView {...props} isEditMode />;
};

export default FragmentBlockEdit;
