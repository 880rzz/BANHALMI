/* Progressive inline contact disclosure. Until activation the link is inert
 * in a template; no CSS-only hiding, network request, or contact logging. */
(() => {
  document.addEventListener('click', event => {
    const button = event.target.closest?.('button[data-contact-reveal]');
    const template = button?.nextElementSibling;
    if (!template?.matches('template[data-contact-target]')) return;
    const link = template.content.firstElementChild?.cloneNode(true);
    if (!link?.matches('a[href^="mailto:"], a[href^="tel:"]')) return;
    button.replaceWith(link);
    template.remove();
    link.focus({ preventScroll: true });
  });
})();
