// The reading-room block: the room opens where its picture is, in a frame, once the reader asks for it.
// On a small screen, or for a new tab, the link does what links do: it opens the room's own page.
(() => {
  'use strict';
  const small = matchMedia('(max-width: 767px), (max-height: 479px)');

  for (const block of document.querySelectorAll('.iwac-reading-room[data-embed]')) {
    block.querySelector('.iwac-reading-room__enter')?.addEventListener('click', (e) => {
      if (small.matches || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      const frame = Object.assign(document.createElement('iframe'), {
        className: 'iwac-reading-room__frame', src: block.dataset.embed, title: block.dataset.title, allow: 'fullscreen',
      });
      block.querySelector('.iwac-reading-room__stage').replaceChildren(frame);
      block.classList.add('is-open');
      frame.focus({ preventScroll: true });
      const { top, bottom } = frame.getBoundingClientRect();
      if (top < 0 || bottom > innerHeight) frame.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  }
})();
