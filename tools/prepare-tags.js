// For a personal build only. Redirect stdout to a file outside the checkout.
import { readFileSync } from 'node:fs';
import { readCatalog, avatarKey } from '../catalog.js';
const raw = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const { index, counts, packed } = readCatalog(raw, { local: true });
if (packed) throw Error('Expected an unpacked source file');
if (process.argv.includes('--counts')) {
    // No names, sources, creator handles, locations or rare labels.
    console.log(
        JSON.stringify(
            {
                schema: 1,
                cards: [],
                total: index.size,
                counts: Object.fromEntries(
                    [...counts].filter(([, n]) => n >= 3).sort(([a], [b]) => a.localeCompare(b)),
                ),
            },
            null,
            2,
        ),
    );
} else {
    const cards = [];
    for (const [avatar, fields] of index) cards.push({ key: await avatarKey(avatar), ...fields });
    console.log(JSON.stringify({ format: 'between-us-personal-v1', cards }));
}
