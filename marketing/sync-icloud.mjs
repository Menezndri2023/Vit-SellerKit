import { cpSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';

const DRIVE = join(homedir(), 'Library', 'Mobile Documents', 'com~apple~CloudDocs');

/** Removes from `dst` what no longer exists in `src`. */
function prune(src, dst) {
  for (const e of readdirSync(dst, { withFileTypes: true })) {
    const s = join(src, e.name);
    const d = join(dst, e.name);
    if (!existsSync(s)) rmSync(d, { recursive: true, force: true });
    else if (e.isDirectory()) prune(s, d);
  }
}

/**
 * Copies a campaign folder to iCloud Drive in place. Never delete the folder and write it again:
 * iCloud is still syncing the deletion and creates empty "name 2" duplicates on the phone.
 */
export function syncToICloud(src, ...path) {
  if (!existsSync(DRIVE)) return;
  const dst = join(DRIVE, ...path);
  cpSync(src, dst, { recursive: true, force: true });
  prune(src, dst);
  console.log(`✓ copie iCloud Drive : ${path.join('/')}`);
}
