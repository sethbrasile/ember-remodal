import type { EmberRemodalOptions, ModalState } from '../components/ember-remodal.js';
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
export declare function registerModal(service: object, name: string, entry: RegistryEntry): void;
export declare function unregisterModal(service: object, name: string, entry: RegistryEntry): void;
/** The entry that currently wins lookups for `name`, if any. */
export declare function lookupModal(service: object, name: string): RegistryEntry | undefined;
/**
 * Matches the old addon's setProperties behavior: overrides merge into any
 * previous ones and persist across subsequent opens until replaced — except
 * within the naming group, where merging is what produces the mismatch.
 * Supplying any one naming key clears the overrides for the others, so they
 * fall back to @options/args rather than to whatever the previous open
 * happened to set.
 */
export declare function mergeServiceOptions(previous: EmberRemodalOptions | null, options: EmberRemodalOptions): EmberRemodalOptions;
//# sourceMappingURL=registry.d.ts.map