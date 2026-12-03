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

// Shared scroll-lock bookkeeping so multiple simultaneously-open modals only
// lock/unlock the document once. The set tracks which modal instances currently
// hold the lock; the document locks on 0 → 1 and unlocks on 1 → 0.
const lockHolders = new Set<object>();
let savedBodyPaddingRight: string | null = null;

// Flipped by `setupRemodal` from `ember-remodal/test-support`. A module-level
// flag is the only mechanism that works in a strict-resolver v2 app, where
// `config:environment` is not a resolvable registration at all (see the
// component's resolveTestingAnimationDisabled, which remains the
// classic-resolver path).
let testSupportAnimationDisabled = false;

export function setTestSupportAnimationDisabled(disabled: boolean): void {
  testSupportAnimationDisabled = disabled;
}

export function isTestSupportAnimationDisabled(): boolean {
  return testSupportAnimationDisabled;
}

export interface ScrollLockState {
  /** How many modal instances currently believe they hold the lock. */
  holders: number;
  /** Whether the document element is actually carrying the lock class. */
  locked: boolean;
  bodyPaddingRight: string;
}

export function scrollLockState(): ScrollLockState {
  return {
    holders: lockHolders.size,
    locked:
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('remodal-is-locked'),
    bodyPaddingRight:
      typeof document === 'undefined' ? '' : document.body.style.paddingRight,
  };
}

export function resetScrollLock(): void {
  const wasHeld = lockHolders.size > 0;
  lockHolders.clear();
  if (typeof document === 'undefined') {
    savedBodyPaddingRight = null;
    return;
  }
  document.documentElement.classList.remove('remodal-is-locked');
  // Only touch the inline style when this module is the reason it is set:
  // `savedBodyPaddingRight` is non-null exactly while a lock is (or was
  // wrongly left) held, and holds whatever the page had before we locked.
  if (wasHeld || savedBodyPaddingRight !== null) {
    document.body.style.paddingRight = savedBodyPaddingRight ?? '';
  }
  savedBodyPaddingRight = null;
}

export function acquireScrollLock(holder: object): void {
  const wasEmpty = lockHolders.size === 0;
  lockHolders.add(holder);
  if (wasEmpty) {
    // Measure before locking: overflow-hidden removes the scrollbar.
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    savedBodyPaddingRight = document.body.style.paddingRight;
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    document.documentElement.classList.add('remodal-is-locked');
  }
}

export function releaseScrollLock(holder: object): void {
  const removed = lockHolders.delete(holder);
  if (removed && lockHolders.size === 0) {
    document.documentElement.classList.remove('remodal-is-locked');
    document.body.style.paddingRight = savedBodyPaddingRight ?? '';
    savedBodyPaddingRight = null;
  }
}
