import { installCommand, stylesheetImport } from '../package-examples.ts';
import { pageTitle } from 'ember-page-title';
import { LinkTo } from '@ember/routing';
import DemoExample from '../components/demo-example.gts';
import appSrc from '../app.gts?highlight';

const GLINT_REGISTRY = `// types/glint.d.ts
import '@glint/environment-ember-loose';
import type EmberRemodalRegistry from 'ember-remodal/template-registry';

declare module '@glint/environment-ember-loose/registry' {
  export default interface Registry extends EmberRemodalRegistry {}
}`;

<template>
  {{pageTitle "Install"}}

  <h1>Install</h1>
  <p class="docs-lede">Requirements, the install command, the stylesheet import,
    Glint setup, and how to register the addon in a strict-resolver app.</p>

  <section class="docs-section">
    <h2>Requirements</h2>
    <ul>
      <li><strong>Ember &gt;= 5.8.</strong>
        Works in any Embroider/Vite app, and in classic builds with
        <code>ember-auto-import</code>
        2 and webpack 5 in the host app. Use beta.2 or later for the default
        classic webpack build. Older Ember versions must stay on the 2.x line.</li>
      <li><strong>Browser floor: Chrome/Edge 99, Firefox 98, Safari 15.4</strong>
        — the addon needs
        <code>dialog.showModal()</code>
        and
        <code>@layer</code>, and there is no polyfill path.</li>
      <li>jQuery and the
        <code>remodal</code>
        library are no longer used or installed.</li>
      <li><code>ember-wormhole</code>
        is no longer a dependency — the yielded
        <code>m.open</code>
        trigger is portaled with Ember's built-in
        <code>in-element</code>
        helper.</li>
      <li><code>@glimmer/component</code>
        is a peer dependency. Check that your app resolves version
        <code>1.1.2</code>
        or later.</li>
      <li>Published as a v2 addon, auto-discovered by ember-cli/Embroider.</li>
    </ul>
  </section>

  <section class="docs-section">
    <h2>Install</h2>
    <pre><code>{{installCommand}}</code></pre>
  </section>

  <section class="docs-section">
    <h2>Stylesheet</h2>
    <p>The theme is imported by the component, so there is nothing to add to
      your build. If you want to control when it loads, import it yourself:
      <code>{{stylesheetImport}}</code>. It ships inside
      <code>@layer ember-remodal</code>, so unlayered app CSS overrides it
      without a specificity fight — see
      <LinkTo @route="styling">Styling & theming</LinkTo>.</p>
  </section>

  <section class="docs-section">
    <h2>TypeScript and Glint</h2>
    <p>The package ships its own types and Glint signatures. In a strict-mode
      app (<code>.gjs</code>
      /
      <code>.gts</code>), importing the component is all Glint needs. In a
      loose-mode (classic)
      <code>.hbs</code>
      template, where the component is resolved by name, add the addon's
      template registry to your own. Without it, Glint reports a type error on
      every
      <code>ember-remodal</code>
      invocation.</p>
    <pre><code>{{GLINT_REGISTRY}}</code></pre>
    <p>Keep the
      <code>import type</code>:
      <code>ember-remodal/template-registry</code>
      contains types only and emits no JavaScript.</p>
  </section>

  <section class="docs-section">
    <h2>Registration in a strict-resolver app</h2>
    <p>A strict-resolver app (<code>ember-strict-application-resolver</code>)
      has no runtime resolver, so every module the addon needs — including the
      <code>remodal</code>
      service — has to be listed explicitly. This demo's own
      <code>app.gts</code>
      is the worked example: look at the
      <code>./services/remodal</code>
      entry in its
      <code>modules</code>
      block.</p>
    <DemoExample
      @title="demo-app/app.gts"
      @description="If your app uses the strict resolver, register the remodal service in its module map so components can inject it by name."
      @source={{appSrc}}
    />
  </section>

  <section class="docs-section">
    <h2>Classic (ember-cli) apps</h2>
    <p>Nothing to register. As a v2 addon, ember-remodal is auto-discovered by
      ember-cli/Embroider — install it and import the component.</p>
  </section>
</template>
