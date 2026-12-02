import { pageTitle } from 'ember-page-title';
import OptionsTable from '../../components/options-table.gts';
import type { OptionRow } from '../../components/options-table.gts';
import DemoExample from '../../components/demo-example.gts';
import ActionHooks from '../../examples/options/action-hooks.gts';
import actionHooksSrc from '../../examples/options/action-hooks.gts?highlight';
import CloseReasons from '../../examples/options/close-reasons.gts';
import closeReasonsSrc from '../../examples/options/close-reasons.gts?highlight';

const ROWS: OptionRow[] = [
  {
    name: 'onBeforeOpen',
    type: '() => unknown',
    default: '—',
    description: 'Called before opening; return false to veto the open.',
  },
  {
    name: 'onOpen',
    type: '() => void',
    default: '—',
    description: 'Called after the opening animation completes.',
  },
  {
    name: 'onConfirm',
    type: '() => void',
    default: '—',
    description:
      'Called when the confirm button (or m.confirm / m.confirmAction) fires.',
  },
  {
    name: 'onCancel',
    type: '() => void',
    default: '—',
    description:
      'Called when the cancel button (or m.cancel / m.cancelAction) fires.',
  },
  {
    name: 'onClose',
    type: '(reason?: CloseReason) => void',
    default: '—',
    description:
      "Called after closing; receives 'confirmation', 'cancellation', or undefined.",
  },
];

<template>
  {{pageTitle "Action hooks"}}

  <h1>Action hooks</h1>
  <p class="docs-lede">The five callbacks, shown as toasts and in a log, and
    every path that produces a close reason.</p>

  <OptionsTable @rows={{ROWS}} />

  <p>An open dialog sits in the browser's top layer, above everything else on
    the page, so toasts appear behind it. Each toast disappears after four
    seconds, which means one shown while the modal is open can be gone before
    you close it. The event log in the example below keeps every call in order.</p>

  <DemoExample
    @title="Every hook, and a veto"
    @description="To require a selection before opening a dialog, return false from @onBeforeOpen when the selection is empty. Check “Veto opening” to try that path and watch which callbacks fire."
    @component={{ActionHooks}}
    @source={{actionHooksSrc}}
  />

  <DemoExample
    @title="Close reasons"
    @description="In @onClose, check the reason to tell whether someone chose Confirm or Cancel. Those buttons give you confirmation and cancellation. Escape, a backdrop click, the close button and service.close() leave the reason undefined."
    @component={{CloseReasons}}
    @source={{closeReasonsSrc}}
  />
</template>
