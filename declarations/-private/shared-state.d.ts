/**
 * Internal. Not part of the supported import surface.
 *
 * The addon's module-level state: the document scroll lock shared by every
 * open modal, and the process-wide animation switch flipped by
 * `ember-remodal/test-support`. Both live outside any component instance (and
 * outside `#ember-testing`), which is why a test suite needs a way to read and
 * reset them.
 *
 * It is ONE module on purpose. The component and the published test helpers
 * both import it, and in the built package each reaches the same physical
 * file (`dist/-private/shared-state.js`) through a relative import, so
 * `setupRemodal` resets the very lock the rendered component holds. Applications
 * reach it only through `ember-remodal/test-support`; `package.json#exports`
 * does not expose this path.
 */
export declare function setTestSupportAnimationDisabled(disabled: boolean): void;
export declare function isTestSupportAnimationDisabled(): boolean;
export interface ScrollLockState {
    /** How many modal instances currently believe they hold the lock. */
    holders: number;
    /** Whether the document element is actually carrying the lock class. */
    locked: boolean;
    bodyPaddingRight: string;
}
export declare function scrollLockState(): ScrollLockState;
export declare function resetScrollLock(): void;
export declare function acquireScrollLock(holder: object): void;
export declare function releaseScrollLock(holder: object): void;
//# sourceMappingURL=shared-state.d.ts.map