import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

/** Every file under `dir`, as URL paths relative to it. */
function listFiles(dir: string, prefix = ''): string[] {
  return readdirSync(path.join(dir, prefix), { withFileTypes: true }).flatMap((entry) => {
    const name = prefix ? `${prefix}/${entry.name}` : entry.name;
    return entry.isDirectory() ? listFiles(dir, name) : [name];
  });
}

/** Emits `sw.js` with the list of built files; the version changes whenever any of them does. */
export function serviceWorker(): Plugin {
  const templatePath = path.resolve(__dirname, 'sw.js');
  let outDir = '';

  return {
    name: 'do-assist-service-worker',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      if (!existsSync(path.join(outDir, 'index.html'))) return; // the build failed

      const template = readFileSync(templatePath, 'utf8');
      const files = listFiles(outDir)
        .filter((file) => file !== 'sw.js')
        .sort();

      const hash = createHash('sha256').update(template);
      for (const file of files) hash.update(file).update(readFileSync(path.join(outDir, file)));

      writeFileSync(
        path.join(outDir, 'sw.js'),
        template
          .replace("'__VERSION__'", JSON.stringify(hash.digest('hex').slice(0, 12)))
          .replace('__FILES__', JSON.stringify(['./', ...files])),
      );
    },
  };
}
