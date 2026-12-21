/* Event service only: an explicit play action connects the full-viewport player. */
(() => {
  const button = document.querySelector('[data-event-showreel-play]');
  const dialog = document.getElementById('event-showreel-dialog');
  if (!button || !dialog) return;

  const closeButton = dialog.querySelector('[data-event-showreel-close]');
  const player = dialog.querySelector('[data-event-showreel-player]');
  const videoId = button.closest('[data-youtube-id]')?.dataset.youtubeId;
  if (!closeButton || !player || !/^[\w-]{11}$/.test(videoId || '')) return;
  let native = false;
  let fallbackInert = [];

  function reset() {
    player.replaceChildren(); // Destroy the external browsing context; stop audio and video.
    document.body.classList.remove('event-showreel-open');
    fallbackInert.forEach(node => node.removeAttribute('inert'));
    fallbackInert = [];
    button.focus({preventScroll:true});
  }
  function dismiss() {
    if (!dialog.hasAttribute('open')) return;
    if (native) dialog.close();
    else dialog.removeAttribute('open');
    reset();
  }

  button.addEventListener('click', () => {
    if (dialog.hasAttribute('open')) return;
    native = typeof dialog.showModal === 'function';
    if (native) {
      try { dialog.showModal(); }
      catch { native = false; }
    }
    if (!native) {
      dialog.setAttribute('open', '');
      fallbackInert = [...document.body.children].filter(node =>
        node !== dialog && !node.hasAttribute('inert') && !node.matches('script,style,link,template,noscript'));
      fallbackInert.forEach(node => node.setAttribute('inert', ''));
    }
    document.body.classList.add('event-showreel-open');

    const iframe = document.createElement('iframe');
    iframe.title = dialog.getAttribute('aria-label');
    iframe.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(videoId) +
      '?autoplay=1&rel=0&modestbranding=1&playsinline=1';
    iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen; accelerometer; gyroscope';
    iframe.allowFullscreen = true;
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    player.append(iframe);
    closeButton.focus({preventScroll:true});
  });

  closeButton.addEventListener('click', dismiss);
  dialog.addEventListener('cancel', event => { event.preventDefault(); dismiss(); });
  dialog.addEventListener('close', () => {
    if (!dialog.hasAttribute('open') && player.childElementCount) reset();
  });
  document.addEventListener('keydown', event => {
    if (native || !dialog.hasAttribute('open')) return;
    if (event.key === 'Escape') { event.preventDefault(); dismiss(); }
  });
  document.addEventListener('focusin', event => {
    if (!native && dialog.hasAttribute('open') && !dialog.contains(event.target))
      closeButton.focus({preventScroll:true});
  });
})();
