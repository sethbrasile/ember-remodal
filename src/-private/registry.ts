/**
 * Internal. Not part of the supported import surface.
 *
 * The connection between a rendered `<EmberRemodal>` and the `remodal` service
 * that looks it up by name. It lives in its own module so that neither class
 * has to declare a public member the other can call: the component registers
 * an entry here, and the service reads entries from here, and applications
 * see neither the registration API nor the option plumbing behind it.
 */
import { warn } from '@ember/debug';
import type {
  EmberRemodalOptions,
  ModalState,
} from '../components/ember-remodal.gts';

/**
 * What `service.open()` and `service.close()` resolve to, and what every
 * operation on it resolves to in turn: the rendered modal instance, seen
 * through the five members applications may rely on.
 *
 * A handle stays bound to the instance it came from, even after a newer modal
 * registers under the same name. Its `state` is live. The four operations are
 * bound, so they can be detached and passed around (`{{on "click" h.close}}`,
 * `.then(h.open)`); their `this: void` receivers say so to the type checker.
 */
export interface RemodalHandle {
  readonly state: ModalState;
  open(this: void): Promise<RemodalHandle>;
  close(this: void): Promise<RemodalHandle>;
  confirm(this: void): Promise<RemodalHandle>;
  cancel(this: void): Promise<RemodalHandle>;
}

/**
 * One rendered modal as the service sees it. The handle is what callers get
 * back; the other two members let the service apply `open(name, options)`
 * without the component exposing its overrides.
 */
export interface RegistryEntry {
  readonly handle: RemodalHandle;
  isDestroyed(): boolean;
  /** Merges service-supplied options onto the modal's existing overrides. */
  applyOptions(options: EmberRemodalOptions): void;
}

type Registry = Map<string, RegistryEntry[]>;

// Stored ON the service instance, so each owner (each app, each test) gets its
// own registry and nothing outlives the service it belongs to. Not a
// module-local WeakMap: an app can end up with two installed copies of this
// addon, with a component from one injecting the service from the other, and
// both copies must find the same registry. `Symbol.for` is shared across
// copies; the major version in the key keeps a future, incompatible entry
// shape from colliding with this one. The property is non-enumerable and
// symbol-keyed, so it is not part of the service's declared or visible API.
const REGISTRY_KEY = Symbol.for('ember-remodal.service-registry.v3');

function existingRegistry(service: object): Registry | undefined {
  return (service as { [REGISTRY_KEY]?: Registry })[REGISTRY_KEY];
}

function registryFor(service: object): Registry {
  let registry = existingRegistry(service);
  if (!registry) {
    registry = new Map();
    Object.defineProperty(service, REGISTRY_KEY, { value: registry });
  }
  return registry;
}

// A stack per name, not a single entry: duplicate names are a mistake worth
// warning about, but the last-writer-wins Map they used to share meant
// destroying the winner left every earlier modal permanently unreachable —
// routinely the case when a route renders its own copy of a modal the
// application template already renders. The newest registration still wins
// lookups; unregistering it uncovers the one it shadowed.
export function registerModal(
  service: object,
  name: string,
  entry: RegistryEntry,
): void {
  const registry = registryFor(service);
  const stack = registry.get(name);
  warn(
    `ember-remodal: a modal is already registered with the service under the name "${name}". The most recently rendered one wins lookups until it is destroyed — give each service-driven modal a unique "name".`,
    stack === undefined || stack.length === 0 || stack.at(-1) === entry,
    { id: 'ember-remodal.duplicate-service-name' },
  );
  if (stack === undefined) {
    registry.set(name, [entry]);
  } else if (stack.at(-1) !== entry) {
    // Re-registering an entry already on top is a no-op; anything else goes
    // on top and shadows what was there.
    stack.push(entry);
  }
}

export function unregisterModal(
  service: object,
  name: string,
  entry: RegistryEntry,
): void {
  const registry = existingRegistry(service);
  const stack = registry?.get(name);
  if (!registry || !stack) {
    return;
  }
  // Search rather than pop: a shadowed modal can be torn down before the one
  // shadowing it (independent `{{#if}}`s, a route exiting under the
  // application template), and that must not evict the live entry.
  const index = stack.lastIndexOf(entry);
  if (index === -1) {
    return;
  }
  stack.splice(index, 1);
  if (stack.length === 0) {
    registry.delete(name);
  }
}

/** The entry that currently wins lookups for `name`, if any. */
export function lookupModal(
  service: object,
  name: string,
): RegistryEntry | undefined {
  return existingRegistry(service)?.get(name)?.at(-1);
}

// Overrides for the three naming options replace one another across calls. A
// later `open(name, { title })` must not leave the previous call's `ariaLabel`
// winning, or the dialog announces one thing while displaying another
// (WCAG 4.1.2, 1.3.1). Everything else still merges, which is 2.x's
// setProperties parity and is covered by its own regression tests.
const NAMING_KEYS = ['title', 'ariaLabel', 'ariaLabelledBy'] as const;

/**
 * Matches the old addon's setProperties behavior: overrides merge into any
 * previous ones and persist across subsequent opens until replaced — except
 * within the naming group, where merging is what produces the mismatch.
 * Supplying any one naming key clears the overrides for the others, so they
 * fall back to @options/args rather than to whatever the previous open
 * happened to set.
 */
export function mergeServiceOptions(
  previous: EmberRemodalOptions | null,
  options: EmberRemodalOptions,
): EmberRemodalOptions {
  const merged: EmberRemodalOptions = { ...previous, ...options };
  if (NAMING_KEYS.some((key) => key in options)) {
    for (const key of NAMING_KEYS) {
      if (!(key in options)) {
        delete merged[key];
      }
    }
  }
  return merged;
}
