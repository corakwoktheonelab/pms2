#!/usr/bin/env node
/**
 * Sync shared TheOne UI CSS files to all consumers.
 *
 * Source of truth:
 * - shared/theone-ui/tokens.css
 * - shared/theone-ui/components.css
 *
 * Targets:
 * - os-frontend-app/theone-ui/*.css
 * - ../tenant-management/frontend/src/styles/theone-*.css
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SOURCE_DIR = path.join(ROOT, 'shared', 'theone-ui');

const TARGETS = [
  {
    source: 'tokens.css',
    destinations: [
      path.join(ROOT, 'os-frontend-app', 'theone-ui', 'tokens.css'),
      path.join(ROOT, '..', 'tenant-management', 'frontend', 'src', 'styles', 'theone-tokens.css'),
    ],
  },
  {
    source: 'components.css',
    destinations: [
      path.join(ROOT, 'os-frontend-app', 'theone-ui', 'components.css'),
      path.join(ROOT, '..', 'tenant-management', 'frontend', 'src', 'styles', 'theone-components.css'),
    ],
  },
];

const mode = process.argv.includes('--check') ? 'check' : 'write';

function readSource(filename) {
  const sourcePath = path.join(SOURCE_DIR, filename);
  if (!fs.existsSync(sourcePath)) {
    throw new Error(`Missing source file: ${sourcePath}`);
  }
  return fs.readFileSync(sourcePath, 'utf8');
}

function normalize(content) {
  return content.replace(/\r\n/g, '\n').replace(/\s+$/, '') + '\n';
}

function run() {
  let changed = 0;

  for (const item of TARGETS) {
    const source = normalize(readSource(item.source));

    for (const dest of item.destinations) {
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      const existing = fs.existsSync(dest) ? normalize(fs.readFileSync(dest, 'utf8')) : '';

      if (existing !== source) {
        changed += 1;
        if (mode === 'write') {
          fs.writeFileSync(dest, source, 'utf8');
          console.log(`UPDATED ${path.relative(ROOT, dest)}`);
        } else {
          console.log(`OUT_OF_SYNC ${path.relative(ROOT, dest)}`);
        }
      } else {
        console.log(`OK ${path.relative(ROOT, dest)}`);
      }
    }
  }

  if (mode === 'check' && changed > 0) {
    process.exitCode = 1;
    console.error(`\n${changed} file(s) are out of sync. Run: node scripts/sync-theone-ui.js`);
    return;
  }

  console.log(`\nDone (${mode}).`);
}

run();
