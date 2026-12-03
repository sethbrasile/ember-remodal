import _Service from '@ember/service';
import { waitForPromise } from '@ember/test-waiters';
import { lookupModal } from '../-private/registry.js';

const Service = _Service !== null && typeof _Service === "object" && "default" in _Service ? _Service.default : _Service;
function missingModalMessage(name) {
  return `The requested modal, "${name}" can not be opened because it is not rendered in the current route. In order to use ember-remodal as a service, an instance of {{ember-remodal}} must currently be rendered, with "forService=true". Try putting it in your application template.`;
}

// Registration is internal: a rendered `<EmberRemodal @forService={{true}}>`
// registers itself with this instance through `../-private/registry.ts`, and
// the methods below read from the same per-service registry. Duplicate names
// stack — the newest wins lookups, and destroying it uncovers the one it
// shadowed.
class RemodalService extends Service {
  open(name = 'ember-remodal', opts) {
    const entry = lookupModal(this, name);
    if (!entry) {
      return Promise.reject(new Error(missingModalMessage(name)));
    }
    if (!opts) {
      return entry.handle.open();
    }
    return waitForPromise(applyOptionsThenOpen(entry, opts));
  }
  close(name = 'ember-remodal') {
    const entry = lookupModal(this, name);
    if (!entry) {
      return Promise.reject(new Error(missingModalMessage(name)));
    }
    return entry.handle.close();
  }
}
async function applyOptionsThenOpen(entry, opts) {
  // The option overrides are a tracked write, and open() is routinely called
  // from a component constructor or a route hook that is still inside the
  // render transaction which already read those options — writing there trips
  // Ember's backtracking-rerender assertion. Yielding a microtask puts the
  // write after that transaction has closed while still keeping it BEFORE the
  // open transition starts, so the modal never animates open showing stale
  // content.
  await Promise.resolve();
  if (entry.isDestroyed()) {
    return entry.handle;
  }
  entry.applyOptions(opts);
  return entry.handle.open();
}

export { RemodalService as default };
//# sourceMappingURL=remodal.js.map
