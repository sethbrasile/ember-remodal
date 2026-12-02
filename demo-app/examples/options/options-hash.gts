import EmberRemodal from '#src/components/ember-remodal.gts';
import type { EmberRemodalOptions } from '#src/index.ts';

// One object can configure several modals the same way.
const DISCARD_PROMPT: EmberRemodalOptions = {
  title: 'Discard this draft?',
  text: 'Your unsaved changes will be lost.',
  confirmButton: 'Discard',
  cancelButton: 'Keep editing',
};

<template>
  {{! @title is overridden: the @options hash wins over an argument. }}
  <EmberRemodal
    @openButton="Open a modal set up by @options"
    @openButtonClasses="demo-button"
    @title="This title loses to the hash"
    @options={{DISCARD_PROMPT}}
  />
</template>
