/* eslint-disable no-console */
import { getOwner } from '@ember/application';

export const MIGRATION_GUIDE =
  'https://github.com/sethbrasile/ember-remodal/blob/master/MIGRATION.md';

export const INTERNAL_CALL = '__ember-remodal-internal-call__';

let warned = Object.create(null);

export function getConfig(instance) {
  try {
    let owner = getOwner(instance);
    return owner && owner.resolveRegistration('config:environment');
  } catch (e) {
    // Consumers without the classic config registration can still use the modal.
    return undefined;
  }
}

// Use console.warn so the upgrade notice also reaches production builds.
export function warnOnce(config, id, message, anchor) {
  if (warned[id]) {
    return;
  }

  try {
    let options = config && config['ember-remodal'];
    if ((options && options.silenceDeprecations) || typeof console === 'undefined' || !console.warn) {
      return;
    }

    warned[id] = true;
    let link = anchor ? `${MIGRATION_GUIDE}#${anchor}` : MIGRATION_GUIDE;
    console.warn(`[ember-remodal] DEPRECATION (${id}): ${message} See ${link}`);
  } catch (e) {
    // A host's config getter or console hook must never interrupt a modal action.
  }
}

export function _resetWarnings() {
  warned = Object.create(null);
}
