import { pageTitle } from 'ember-page-title';
import DemoExample from '../../components/demo-example.gts';
import ServiceBasic from '../../examples/service/service-basic.gts';
import serviceBasicSrc from '../../examples/service/service-basic.gts?highlight';
import ServiceOptions from '../../examples/service/service-options.gts';
import serviceOptionsSrc from '../../examples/service/service-options.gts?highlight';
import ServiceMissing from '../../examples/service/service-missing.gts';
import serviceMissingSrc from '../../examples/service/service-missing.gts?highlight';

<template>
  {{pageTitle "The remodal service"}}

  <h1>The remodal service</h1>
  <p class="docs-lede">Rendering a named, service-driven modal and opening it
    from anywhere with options merged at open time.</p>

  <p>Render one modal with
    <code>@forService</code>
    set to true — typically in your application template, so it is always
    available — and give it a unique
    <code>@name</code>. From anywhere in the app,
    <code>remodal.open(name, options?)</code>
    and
    <code>remodal.close(name)</code>
    drive it. Both return a
    <code>Promise&lt;RemodalHandle&gt;</code>
    for the rendered modal. Await the transition, then read the handle’s state
    or call open(), close(), confirm() or cancel() on it. Options resolve in
    precedence order: service overrides passed to
    <code>open()</code>
    win over an
    <code>@options</code>
    hash, which wins over direct arguments.</p>

  <DemoExample
    @title="Open a named modal"
    @description="Use the remodal service when the trigger lives in another component. Give the rendered modal a name and pass that name to open() from the trigger’s handler."
    @component={{ServiceBasic}}
    @source={{serviceBasicSrc}}
  />

  <DemoExample
    @title="Options at open time"
    @description="Reuse one dialog for a delete prompt and a saved notice. Each call to open() supplies its own title, message and confirm button label."
    @component={{ServiceOptions}}
    @source={{serviceOptionsSrc}}
  />

  <DemoExample
    @title="Opening an unrendered name"
    @description="A route change can remove a dialog while another component still knows its name. Catch the rejection from open() or close() when the named dialog has left the page."
    @component={{ServiceMissing}}
    @source={{serviceMissingSrc}}
  />
</template>
