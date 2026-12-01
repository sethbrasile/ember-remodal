import { on } from '@ember/modifier';
import EmberRemodal from '#src/components/ember-remodal.gts';

<template>
  <EmberRemodal
    @openButton="Open with Escape suppressed"
    @openButtonClasses="demo-button"
    @title="Escape is suppressed here"
    @closeOnEscape={{false}}
    @disableNativeClose={{true}}
    @hasCustomKeyboardExit={{true}}
    as |m|
  >
    <p>Use the button below to close this dialog with the keyboard.</p>
    <button type="button" class="remodal-cancel" {{on "click" m.closeAction}}>I
      agree, close this</button>
  </EmberRemodal>
</template>
