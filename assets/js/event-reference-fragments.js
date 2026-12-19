/* Preserve links shared before the three localized event reference pages moved. */
(() => {
  const destinations = {
    '/event-photography/': '/event-references/',
    '/de-at/eventfotografie/': '/de-at/eventreferenzen/',
    '/hu/rendezvenyfotozas/': '/hu/rendezvenyreferenciak/'
  };
  const migrated = /^#(?:event-references|published-[a-z0-9-]+|linkedin-amcham-austria-retail-battleground-20261127|curated-event-albums|vienna-diplomatic-references|budapest-institutional-references|vienna-cultural-references|other-credited-publications|golin-ketchum-austria|rolunk-gazdik-anna-vienna-ambassador-photo-credit-2026)$/;
  const redirect = () => {
    const path = location.pathname.replace(/index\.html$/, '').replace(/\/?$/, '/');
    const page = destinations[path];
    if (page && migrated.test(location.hash)) location.replace(page + location.hash);
  };
  redirect();
  addEventListener('hashchange', redirect);
})();
