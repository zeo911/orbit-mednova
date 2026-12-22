/**
 * Search links: head-neck.html?q=carotid (the landing page search) opens the model at that structure.
 *  - one clear match: select it and fly to it
 *  - several: list them in the Structures tab
 *  - none here, but the eye or foundation model has it: go there
 *  - none at all: say so, in the Structures tab
 */
import { infoOf, prettify } from './anatomy/data';
import { modelWith, searchStructures } from './anatomy/search';
import { MODELS, modelHref } from './models';
import { useStore } from './store';

/** The search this page was opened with, if any. */
export const LINK_QUERY = (new URLSearchParams(location.search).get('q') ?? '').trim();

/** Call once the model is loaded. */
export function openSearchLink() {
  const { rig, select, showToast, setLeftTab, setStructQuery, setPanel } = useStore.getState();
  if (!rig || !LINK_QUERY) return;
  const { keys, top, part } = searchStructures(rig, LINK_QUERY);

  if (top) {
    select(top, true);
    if (part) showToast(`${prettify(part)} — shown as part of ${infoOf(top).name}`, 4000);
    return;
  }

  const other = keys.length ? undefined : MODELS.find((m) => m.id === modelWith(LINK_QUERY));
  if (other) {
    const url = new URL(modelHref(other), location.href);
    url.searchParams.set('q', LINK_QUERY);
    location.replace(url);
    return;
  }

  setStructQuery(LINK_QUERY);
  setLeftTab('list');
  if (window.innerWidth <= 960) setPanel('left');
  const n = keys.length;
  showToast(
    n === 0 ? `No structures match “${LINK_QUERY}”`
      : n === 1 ? `Closest match for “${LINK_QUERY}” is in the list`
        : `${n} structures match “${LINK_QUERY}” — pick one from the list`,
    4000,
  );
}
