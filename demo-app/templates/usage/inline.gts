import { pageTitle } from 'ember-page-title';
import { LinkTo } from '@ember/routing';
import DemoExample from '../../components/demo-example.gts';
import InlineSimple from '../../examples/usage/inline-simple.gts';
import inlineSimpleSrc from '../../examples/usage/inline-simple.gts?highlight';
import InlineStyled from '../../examples/usage/inline-styled.gts';
import inlineStyledSrc from '../../examples/usage/inline-styled.gts?highlight';
import InlineActions from '../../examples/usage/inline-actions.gts';
import inlineActionsSrc from '../../examples/usage/inline-actions.gts?highlight';

<template>
  {{pageTitle "Inline usage"}}

  <h1>Inline usage</h1>
  <p class="docs-lede">Rendering a whole modal — trigger included — from a
    single self-closing component invocation.</p>

  <p>The inline form renders everything from arguments: the trigger (<code
    >@openButton</code>), the title and text, and the confirm/cancel buttons.
    The trigger is portaled outside the
    <code>&lt;dialog&gt;</code>, so it stays where you invoked the component
    even though the dialog itself renders in the browser's top layer. Callbacks
    are plain functions in 3.0, not string action names — see
    <LinkTo @route="migration">Migrating from 2.x</LinkTo>.</p>

  <DemoExample
    @title="Simple inline modal"
    @description="For a yes-or-no question, supply the prompt and button labels. EmberRemodal renders the trigger and both choices for you."
    @component={{InlineSimple}}
    @source={{inlineSimpleSrc}}
  />

  <DemoExample
    @title="With classes and a modifier"
    @description="Keep the built-in buttons while matching your app’s styles. Here @modifier gives the dialog a dark theme, and the button classes give Confirm and Cancel rounded ends."
    @component={{InlineStyled}}
    @source={{inlineStyledSrc}}
  />

  <DemoExample
    @title="With function actions"
    @description="To save a change on Confirm or discard it on Cancel, pass a callback for each choice. The list under the button shows which callbacks run and what reason reaches @onClose."
    @component={{InlineActions}}
    @source={{inlineActionsSrc}}
  />
</template>
