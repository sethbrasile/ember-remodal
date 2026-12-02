import { pageTitle } from 'ember-page-title';
import { LinkTo } from '@ember/routing';
import DemoExample from '../components/demo-example.gts';
import NamedDialog from '../examples/accessibility/named-dialog.gts';
import namedDialogSrc from '../examples/accessibility/named-dialog.gts?highlight';
import EscapeRules from '../examples/accessibility/escape-rules.gts';
import escapeRulesSrc from '../examples/accessibility/escape-rules.gts?highlight';

<template>
  {{pageTitle "Accessibility"}}

  <h1>Accessibility</h1>
  <p class="docs-lede">Naming the dialog, the Escape rules, where focus goes
    after closing, and the focusable-control requirement for yielded blocks.</p>

  <section class="docs-section">
    <h2>Native &lt;dialog&gt;</h2>
    <p>The modal is a native
      <code>&lt;dialog&gt;</code>
      opened with
      <code>showModal()</code>: it renders in the browser's top layer, contains
      focus while open, and handles Escape natively (intercepted so the closing
      animation still plays). Content outside the open dialog is inert to
      assistive technology courtesy of the platform — no
      <code>aria-hidden</code>
      bookkeeping needed.</p>
  </section>

  <section class="docs-section">
    <h2>Naming</h2>
    <p>A dialog needs an accessible name when it opens. Use
      <code>@ariaLabelledBy</code>
      to point to an existing label by ID. That takes precedence over
      <code>@ariaLabel</code>, which supplies the name directly. If you omit
      both, the dialog uses
      <code>@title</code>
      as its label.</p>
    <DemoExample
      @title="Three ways to name a dialog"
      @description="Give screen readers a name to announce when the dialog opens. Choose the built-in title, point to a heading in your content, or supply a label when there is no visible heading."
      @component={{NamedDialog}}
      @source={{namedDialogSrc}}
    />
  </section>

  <section class="docs-section">
    <h2>Escape rules</h2>
    <p>Setting
      <code>closeOnEscape</code>
      to false is honored only while the modal has some other way out, decided
      by
      <strong>enumerating the exits the addon renders</strong>
      — not by scanning the DOM for something focusable. With none of those,
      Escape closes the modal anyway, because focus containment makes an
      unclosable modal a real keyboard trap (WCAG 2.1.2). This is not dev-only
      behavior: a development warning explains it, but production behaves the
      same way. Escape can also force-close a modal even with
      <code>closeOnEscape</code>
      set to false, in browsers implementing the HTML close-watcher algorithm,
      when the window has no history-action activation — a platform behavior,
      not addon behavior.</p>
    <DemoExample
      @title="A declared custom keyboard exit"
      @description="If you hide the close button and turn off Escape, provide a button that keyboard users can reach. Open the dialog, tab to the agreement button and activate it to leave."
      @component={{EscapeRules}}
      @source={{escapeRulesSrc}}
    />
  </section>

  <section class="docs-section">
    <h2>Focus after closing</h2>
    <p>The browser, not the addon, puts focus back when the dialog closes.
      <code>showModal()</code>
      records which element had focus when the modal opened, and focus returns
      to it once the closing animation finishes, roughly 300ms after
      <code>close()</code>
      is called. That element is not always the button that opened the modal:
      Safari does not focus a button when it is clicked, so the recorded element
      is often
      <code>&lt;body&gt;</code>. If your flow needs focus in a particular place
      after closing, move it yourself in
      <code>@onClose</code>.</p>
  </section>

  <section class="docs-section">
    <h2>The focusable-control requirement</h2>
    <p>The yielded
      <code>m.open</code>
      /
      <code>m.confirm</code>
      /
      <code>m.cancel</code>
      components render a click-delegating
      <code>&lt;span&gt;</code>, so their blocks must contain your own focusable
      control —
      <code>&lt;m.open&gt;Open&lt;/m.open&gt;</code>
      works with a mouse but is unreachable by keyboard (WCAG 2.1.1). See
      <LinkTo @route="usage.yielded">Yielded controls</LinkTo>.</p>
  </section>

  <section class="docs-section">
    <h2>Naming attributes on the rendered markup</h2>
    <p>A rendered modal carries a generated
      <code>id</code>
      on its
      <code>&lt;h2&gt;</code>, an
      <code>aria-labelledby</code>
      (or
      <code>aria-label</code>) on the
      <code>&lt;dialog&gt;</code>, and an
      <code>aria-label</code>
      plus
      <code>title</code>
      on the close button.</p>
  </section>

  <section class="docs-section">
    <h2>Motion and contrast</h2>
    <p>Reduced motion and forced-colors support are covered on
      <LinkTo @route="styling">Styling & theming</LinkTo>.</p>
  </section>
</template>
