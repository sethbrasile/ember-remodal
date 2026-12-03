import _Component from '@glimmer/component';
import { warn } from '@ember/debug';
import { on } from '@ember/modifier';
import { modifier } from 'ember-modifier';
import { hasFocusableDescendant } from '../../-private/focusable.js';
import { precompileTemplate } from '@ember/template-compilation';
import { setComponentTemplate } from '@ember/component';

const Component = _Component !== null && typeof _Component === "object" && "default" in _Component ? _Component.default : _Component;
// The focusability predicate behind the warning below lives in
// `-private/focusable.ts`, so this public module exports only the component and
// its signature.
const MISSING_FOCUSABLE_CONTENT_MESSAGE = 'ember-remodal: the yielded <m.open> / <m.confirm> / <m.cancel> components render a click-delegating <span>, so the block must contain your own focusable control. `<m.open>Open modal</m.open>` produces a trigger that mouse users can click but keyboard users can never reach (WCAG 2.1.1). Wrap the label in a real control: `<m.open><button type="button">Open modal</button></m.open>`.';
class ErButton extends Component {
  handleClick = event => {
    // Deliberately no preventDefault here: the wrapper must not swallow the
    // default behavior of consumer content (checkboxes, form controls, real
    // links). The open trigger's link-safety preventDefault lives in the
    // modal's handleOpenClick instead.
    //
    // The return value is not discarded. `@onClick` is public and returns
    // `unknown`: the modal's own handlers come out of its error funnel and
    // never reject, but a consumer-supplied handler can, and a rejection
    // dropped here becomes a global unhandledrejection attributable to nothing
    // — a hard failure under Ember's test error validation. Promise.resolve()
    // makes a non-promise return a no-op. A synchronous throw is left alone:
    // it reaches window.onerror with this listener still on the stack, which is
    // both attributable and what a DOM event handler is supposed to do.
    void Promise.resolve(this.args.onClick(event)).catch(error => {
      console.error(error);
    });
  };
  // Dev-only guardrail. `warn` rather than `assert` on purpose: the check reads
  // the consumer's rendered DOM, and content that arrives a tick late (an
  // awaited component, a flipped {{#if}}) can legitimately be focusable without
  // being focusable *yet*. A throwing assert would take a working application
  // down over a heuristic; a warning is loud, dev-only, and harmless when wrong.
  // The re-check on a microtask covers the synchronously-resolved async case.
  auditFocusableContent = modifier(element => {
    let cancelled = false;
    if (!hasFocusableDescendant(element)) {
      void Promise.resolve().then(() => {
        if (cancelled || !element.isConnected) {
          return;
        }
        warn(MISSING_FOCUSABLE_CONTENT_MESSAGE, hasFocusableDescendant(element), {
          id: 'ember-remodal.er-button-without-focusable-content'
        });
      });
    }
    return () => {
      cancelled = true;
    };
  });
  static {
    setComponentTemplate(precompileTemplate("{{!-- The span is a click-delegating wrapper: consumers put their own real\n    interactive element (usually a <button>) in the block, so giving the\n    wrapper a role or tabindex would double up on semantics/focus. The\n    disable is re-armed below, so it covers only these two spans rather\n    than everything to the end of the template. --}}\n{{!-- template-lint-disable no-invalid-interactive --}}\n{{#if @destination}}\n  {{#in-element @destination insertBefore=null}}\n    <span class=\"er-button\" {{on \"click\" this.handleClick}} {{this.auditFocusableContent}} ...attributes>{{yield}}</span>\n  {{/in-element}}\n{{else}}\n  <span class=\"er-button\" {{on \"click\" this.handleClick}} {{this.auditFocusableContent}} ...attributes>{{yield}}</span>\n{{/if}}\n{{!-- template-lint-enable no-invalid-interactive --}}", {
      strictMode: true,
      scope: () => ({
        on
      })
    }), this);
  }
}

export { ErButton as default };
//# sourceMappingURL=er-button.js.map
