/**
 * Internal. Not part of the supported import surface.
 *
 * The focusability predicate behind `ErButton`'s trigger-reachability warning.
 * It lives here rather than in the button's module so that
 * `ember-remodal/components/ember-remodal/er-button` exports only the
 * component and its signature.
 */
export declare function hasFocusableDescendant(root: Element | null): boolean;
//# sourceMappingURL=focusable.d.ts.map