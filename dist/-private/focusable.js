/**
 * Internal. Not part of the supported import surface.
 *
 * The focusability predicate behind `ErButton`'s trigger-reachability warning.
 * It lives here rather than in the button's module so that
 * `ember-remodal/components/ember-remodal/er-button` exports only the
 * component and its signature.
 */

// Anything that can take keyboard focus. Deliberately lenient — disabled
// controls, `tabindex="-1"` and programmatically-focused containers all count,
// because a false "your trigger is keyboard-unreachable" warning is worse than
// a missed one. `<button>` alone covers the overwhelmingly common case.
//
// That error bias is correct HERE and nowhere else. This predicate is for the
// trigger-reachability warning in er-button.gts, full stop. It used to back the
// modal's "does this have a way out?" gate too, where the bias inverts: a false
// positive there suppressed Escape and left the user trapped. The modal now
// enumerates its exits instead (see `exits` in ember-remodal.gts) — do not
// wire this back into that decision.
const FOCUSABLE_SELECTOR = ['a[href]', 'area[href]', 'button', 'details', 'summary', 'iframe', 'input', 'select', 'textarea', 'audio[controls]', 'video[controls]', '[contenteditable]:not([contenteditable="false"])', '[tabindex]'].join(',');
function hasFocusableDescendant(root) {
  return root !== null && root.querySelector(FOCUSABLE_SELECTOR) !== null;
}

export { hasFocusableDescendant };
//# sourceMappingURL=focusable.js.map
