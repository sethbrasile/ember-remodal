import { pageTitle } from 'ember-page-title';
import DemoExample from '../../components/demo-example.gts';
import PromiseChain from '../../examples/service/promise-chain.gts';
import promiseChainSrc from '../../examples/service/promise-chain.gts?highlight';
import PromiseSequences from '../../examples/service/promise-sequences.gts';
import promiseSequencesSrc from '../../examples/service/promise-sequences.gts?highlight';
import PromiseStacked from '../../examples/service/promise-stacked.gts';
import promiseStackedSrc from '../../examples/service/promise-stacked.gts?highlight';
import PromiseAwaitThenMutate from '../../examples/service/promise-await-then-mutate.gts';
import promiseAwaitThenMutateSrc from '../../examples/service/promise-await-then-mutate.gts?highlight';

<template>
  {{pageTitle "Promises"}}

  <h1>Promises</h1>
  <p class="docs-lede">A promise playground: open-then-close chains, sequences
    across two modals, stacked modals, and awaiting an open before mutating
    state.</p>

  <DemoExample
    @title="Open, then auto-close"
    @description="For a short-lived notice, start the timer after the opening animation finishes. This example waits one second, then calls close() on the modal returned by open()."
    @component={{PromiseChain}}
    @source={{promiseChainSrc}}
  />

  <DemoExample
    @title="Two modals in sequence"
    @description="Each step waits for the one before it, because open() and close() resolve only when their animation finishes. The first button closes the first modal before opening the second. The second button opens the second modal over the first, then closes only the second."
    @component={{PromiseSequences}}
    @source={{promiseSequencesSrc}}
  />

  <DemoExample
    @title="Open over open"
    @description="Ask for a second confirmation while keeping the original dialog open underneath. Closing the top dialog returns you to the first, with page scrolling still locked."
    @component={{PromiseStacked}}
    @source={{promiseStackedSrc}}
  />

  <DemoExample
    @title="Await open, then mutate"
    @description="To replace an opening message once the dialog is visible, await open() and update the tracked text. The same dialog shows the new message."
    @component={{PromiseAwaitThenMutate}}
    @source={{promiseAwaitThenMutateSrc}}
  />
</template>
