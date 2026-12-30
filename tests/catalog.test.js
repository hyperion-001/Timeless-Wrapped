import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { avatarKey, describeFavorites, readCatalog, clues } from '../catalog.js';
import { sample } from '../viewer.js';

const cards = ['Blue', 'Grey', 'White', 'Gold'].map((color, i) => ({
    avatar: color + '.png',
    creator: i === 0 ? '<img src=x>' : 'Someone',
    status: 'pending',
    tags: i === 3 ? [] : ['Tsundere', 'Tsundere', 'Unlisted label'],
    world: i < 2 ? 'Harbor' : null,
}));
const raw = { format: 'timeless-private-flat-tag-draft', cards };
const local = { local: true };

test('draft import is explicit, strips unknown tags and rejects unsafe creator labels', async () => {
    assert.throws(() => readCatalog(raw));
    const catalog = readCatalog(raw, local);
    assert.deepEqual(catalog.index.get('Blue.png').tags, ['Tsundere']);
    assert.equal(catalog.index.get('Blue.png').creator, null);
    const result = await describeFavorites(cards, catalog);
    assert.deepEqual(result.hint, { tag: 'Tsundere', matches: 3, total: 4 });
    assert.equal(result.taste.creator.count, 3);
    assert.equal(result.taste.world.tag, 'Harbor');
    assert.equal(result.taste.tag.count, 3);
    assert.equal(result.draft, true);
    assert.equal((await describeFavorites([cards[3]], catalog)).hint, null);
    assert.equal(await describeFavorites([{ avatar: 'blue.png' }], catalog), null);
    assert.equal((await describeFavorites(cards.slice(0, 2), catalog)).taste, null);
});

test('rejects repeated keys, unsafe names, and unsupported files', () => {
    for (const data of [
        null,
        {},
        { schema: 1, cards: [] },
        { ...raw, cards: cards.concat(cards[0]) },
        { ...raw, cards: [{ ...cards[0], avatar: '../private.png' }] },
    ]) {
        assert.throws(() => readCatalog(data, local));
    }
    assert.equal(readCatalog({ schema: 1, cards }).index.size, 0);
});

test('personal build and local preview produce identical results', async () => {
    const packed = { format: 'between-us-personal-v1', cards: [] };
    for (const { avatar, ...fields } of cards) packed.cards.push({ ...fields, key: await avatarKey(avatar) });
    assert.deepEqual(
        await describeFavorites(cards, readCatalog(packed)),
        await describeFavorites(cards, readCatalog(raw, local)),
    );
});

test('public registry contains only aggregate counts and no card records', () => {
    const data = JSON.parse(readFileSync(new URL('../registry.json', import.meta.url)));
    assert.deepEqual(Object.keys(data).sort(), ['cards', 'counts', 'schema', 'total']);
    assert.deepEqual(data.cards, []);
    for (const [tag, count] of Object.entries(data.counts)) {
        assert.ok(clues.has(tag) && Number.isInteger(count) && count >= 3 && count <= data.total);
    }
    const { tag, matches, total } = sample.catalog.hint;
    assert.equal(data.total, total);
    assert.equal(data.counts[tag], matches);
    assert.equal(
        sample.ranked.reduce((acc, c) => acc + c.replies, 0),
        sample.replies,
    );
});
