#!/usr/bin/env node
// Retained entry point of the gallery CI gate. There is deliberately no writer:
// the retired pages are redirects and gallery records now belong to Portrait/Brand.
if (process.argv.includes('--write')) {
  throw Error('Fine Art is retired. Update the localized Portrait or Brand gallery and its matching ImageObjects together.');
}
await import('../tests/retired-fine-art-gallery-migration.test.mjs');
