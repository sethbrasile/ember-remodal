import EmberRemodal from '#src/components/ember-remodal.gts';

<template>
  {{! The page content you want blurred carries remodal-bg. }}
  <div class="remodal-bg">
    <img
      class="demo-hero-image"
      src="https://picsum.photos/seed/remodal-bg/480/240"
      width="480"
      height="240"
      alt="A placeholder photograph standing in for page content"
    />
    <p>This photo and paragraph stand in for your page. They blur while any
      modal is open.</p>
  </div>

  {{! The modal sits beside remodal-bg, never inside it. }}
  <EmberRemodal
    @openButton="Open over blurred content"
    @openButtonClasses="demo-button"
    @title="The page behind is blurred"
    @text="Close this dialog and the blur clears."
    @confirmButton="Close"
  />
</template>
