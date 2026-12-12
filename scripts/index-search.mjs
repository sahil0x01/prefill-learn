// Build the full-text index. Pagefind fails on a site with nothing to index, so skip it until
// there is a published lesson or glossary term.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const lessons = JSON.parse(readFileSync('dist/client/search-index.json', 'utf8'));
if (lessons.length) execFileSync('pagefind', ['--site', 'dist/client'], { stdio: 'inherit' });
else console.log('Nothing published yet: skipping the search index.');
