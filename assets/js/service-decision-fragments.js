(() => {
  function revealDecision() {
    let id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (_) { return; }
    if (!id) return;
    const target = document.getElementById(id);
    const decision = target?.closest('[data-service-decision]');
    if (!decision || decision.open) return;
    decision.open = true;
    requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
  }
  revealDecision();
  addEventListener('hashchange', revealDecision);
})();
