import { pageTitle } from 'ember-page-title';
import DemoExample from '../components/demo-example.gts';
import ThemeMidnight from '../examples/styling/theme-midnight.gts';
import themeMidnightSrc from '../examples/styling/theme-midnight.gts?highlight';
import midnightCssSrc from '../styles/demo-midnight.css?highlight';
import BackdropAndParts from '../examples/styling/backdrop-and-parts.gts';
import backdropAndPartsSrc from '../examples/styling/backdrop-and-parts.gts?highlight';
import outlineCssSrc from '../styles/demo-outline.css?highlight';
import PageBlur from '../examples/styling/page-blur.gts';
import pageBlurSrc from '../examples/styling/page-blur.gts?highlight';
import ReducedMotion from '../examples/styling/reduced-motion.gts';
import reducedMotionSrc from '../examples/styling/reduced-motion.gts?highlight';
import themeCssSrc from '#src/styles/ember-remodal.css?highlight';

<template>
  {{pageTitle "Styling & theming"}}

  <h1>Styling & theming</h1>
  <p class="docs-lede">How the theme ships, the custom-property palette, a
    worked custom theme, page blur, and reduced motion / forced colors.</p>

  <section class="docs-section">
    <h2>How the theme ships</h2>
    <p>The whole theme lives inside
      <code>@layer ember-remodal</code>. Unlayered author CSS beats layered CSS
      regardless of specificity or source order, so anything in your own
      stylesheet wins over the addon's defaults without a specificity fight —
      the stylesheet ships as a side-effect import whose bundle position the
      addon cannot control, so this is what makes the override promise hold
      anyway.</p>
  </section>

  <section class="docs-section">
    <h2>Custom properties</h2>
    <p>The palette block near the top of the stylesheet lists every token. Set
      card and button colors on
      <code>.remodal</code>. To theme one dialog, pass a class through
      <code>@modifier</code>
      and set the tokens on
      <code>dialog.remodal-wrapper</code>
      with that class. The dialog also uses the inverse focus-ring color. For a
      backdrop color that works across supported browsers, set
      <code>background</code>
      directly on the dialog’s
      <code>::backdrop</code>, as in the midnight theme below.</p>
    <DemoExample
      @title="src/styles/ember-remodal.css"
      @description="Look up the default CSS custom properties when changing one detail, such as the close icon color or the keyboard focus ring."
      @source={{themeCssSrc}}
    />
  </section>

  <section class="docs-section">
    <h2>A custom theme</h2>
    <DemoExample
      @title="Theming with @modifier"
      @description="Apply the midnight palette to one dialog while the rest of the app keeps its usual theme. The @modifier argument selects which dialog gets the themed styles."
      @component={{ThemeMidnight}}
      @source={{themeMidnightSrc}}
    />
    <DemoExample
      @title="demo-midnight.css"
      @description="When switching to a dark card, pair the button fills, labels and focus rings with the new background. The final rule darkens the backdrop behind the card."
      @source={{midnightCssSrc}}
    />
  </section>

  <section class="docs-section">
    <h2>Targeting parts</h2>
    <p>Every part is addressable:
      <code>dialog.remodal-wrapper</code>
      (and its
      <code>::backdrop</code>),
      <code>.remodal</code>
      (the card),
      <code>.remodal-close</code>,
      <code>.remodal-confirm</code>,
      <code>.remodal-cancel</code>,
      <code>.ember-remodal-title</code>, and
      <code>.ember-remodal-paragraph</code>.</p>
    <DemoExample
      @title="A square, outlined theme"
      @description="Match a design that calls for sharp corners and outlined buttons. Open the dialog to see the card border and both button outlines against the tinted backdrop."
      @component={{BackdropAndParts}}
      @source={{backdropAndPartsSrc}}
    />
    <DemoExample
      @title="demo-outline.css"
      @description="Use these selectors when a theme needs borders or square corners. The demo-outline class limits the card, button and backdrop rules to dialogs using this theme."
      @source={{outlineCssSrc}}
    />
  </section>

  <section class="docs-section">
    <h2>Blurring the page behind a modal</h2>
    <p>Add the
      <code>remodal-bg</code>
      class to the content you want blurred. While any modal is open, the
      stylesheet blurs it with
      <code>filter: blur(3px)</code>. Render the modal outside that element: a
      filter on an ancestor can blur the dialog along with the page. While a
      modal is open, the filter also turns the blurred element into the
      containing block for any
      <code>position: fixed</code>
      element inside it, so put the class on your main content rather than on a
      wrapper around a fixed header or widget.</p>
    <p>Coming from 2.x: CSS keyed on
      <code>.remodal-bg.remodal-is-opened</code>, or on any other
      <code>.remodal-bg.remodal-is-*</code>
      class, no longer matches anything. Move those rules to
      <code>html.remodal-is-locked .remodal-bg</code>.</p>
    <DemoExample
      @title="Page blur with remodal-bg"
      @description="Keep attention on a dialog by blurring the content behind it. Open the dialog: the photo and paragraph blur, and the dialog stays sharp because it sits outside the blurred element."
      @component={{PageBlur}}
      @source={{pageBlurSrc}}
    />
  </section>

  <section class="docs-section">
    <h2>Reduced motion</h2>
    <p>All built-in animations and transitions are suppressed automatically
      under
      <code>prefers-reduced-motion: reduce</code>.
      <code>@disableAnimation</code>
      is the per-modal switch. This checkbox re-states the same rules under a
      class, so the behavior is visible without changing an OS setting.</p>
    <DemoExample
      @title="Simulated reduced motion"
      @description="Preview what someone with reduced motion enabled will see. Check the box, then open and close the dialog to compare it with the animated version."
      @component={{ReducedMotion}}
      @source={{reducedMotionSrc}}
    />
  </section>

  <section class="docs-section">
    <h2>Forced colors</h2>
    <p>Under
      <code>forced-colors: active</code>
      (Windows High Contrast), every background above is overridden by the
      system palette, so the addon gives the card and every button a border,
      gives cancel a dashed border style to keep it distinguishable from
      confirm, and draws focus with a system
      <code>Highlight</code>
      outline. Preview it in Chrome DevTools → Rendering → "Emulate CSS media
      feature forced-colors".</p>
  </section>
</template>
