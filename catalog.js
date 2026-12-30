import { affinity, portraitPath } from './affinity.js';

// Private imports are filtered at the boundary. No raw content advisories,
// unrecognized labels or evidence reach the story or share image.
export const clues = new Set([
    'Banter',
    'Tsundere',
    'Kuudere',
    'Dandere',
    'Slow Burn',
    'Found Family',
    'Adventure',
    'Rivals',
    'Enemies to Lovers',
    'Friends to Lovers',
    'Forced Proximity',
    'Forbidden Love',
    'Comedy',
    'Cozy',
    'Witty',
    'Protective',
    'Playful',
    'Flirtatious',
    'Stoic',
    'Devoted',
    'Curious',
    'Guarded',
    'Mischievous',
    'Sardonic',
    'Sarcastic',
    'Affectionate',
    'Charming',
    'Patient',
    'Observant',
    'Resourceful',
    'Gentle',
    'Charismatic',
    'Shy',
    'Disciplined',
    'Confident',
    'Irreverent',
    'Clever',
    'Wry',
    'Inventive',
    'Determined',
    'Enigmatic',
    'Secret Identity',
    'Second Chance',
    'Hidden Identity',
    'Reunion',
    'Strangers',
    'Vampire',
    'Fae',
    'Dragon',
    'Magic',
    'Witch',
    'Deity',
    'Guardian',
    'Musician',
    'Detective',
    'Royalty',
    'Noble',
    'Scholar',
    'Artist',
    'Inventor',
    'Bodyguard',
    'Academia',
    'Folklore',
    'Mystery',
    'Suspense',
    'Gothic Fantasy',
    'Urban Fantasy',
    'Fantasy',
    'Supernatural',
    'Romance',
    'Sci-Fi',
    'Historical Fiction',
    'Slice of Life',
    'Horror',
    'Drama',
    'Action',
    'Cyberpunk',
    'Space Opera',
    'Gothic Horror',
    'Dark Fantasy',
    'Dark Romance',
    'Dystopia',
    'Survival',
    'Open World',
    'Sandbox',
    'RPG',
    'Longform',
    'Political Intrigue',
    'Lore-Heavy',
    'Melancholy',
    'Fluff',
    'Angst',
    'Modern',
    'Historical',
    '18th Century',
    'OC',
]);
const label = (v) =>
    typeof v === 'string' && v.trim().length && v.length <= 64 && !/[<>\x00-\x1f]/.test(v) ? v.trim() : null;
const labels = (xs) => [...new Set((Array.isArray(xs) ? xs : []).filter((x) => clues.has(x)))];

export function readCatalog(data, { local = false } = {}) {
    const packed = data?.format === 'between-us-personal-v1';
    if (!packed && data?.schema !== 1 && !(local && data?.format === 'timeless-private-flat-tag-draft'))
        throw Error('Unknown registry format');
    if (!Array.isArray(data.cards) || data.cards.length > 5000) throw Error('Invalid registry');
    const index = new Map(),
        counts = new Map(),
        seen = new Set();
    for (const item of data.cards) {
        const key = packed ? item?.key : item?.avatar;
        if (
            typeof key !== 'string' ||
            (packed ? !/^[a-f0-9]{64}$/.test(key) : !portraitPath(key)) ||
            seen.has(key)
        )
            throw Error('Invalid or repeated key');
        seen.add(key);
        if (item.status !== 'approved' && !((local || packed) && item.status === 'pending')) continue;
        const traits = labels(item.traits),
            tags = labels([...(Array.isArray(item.tags) ? item.tags : []), ...traits]);
        index.set(key, {
            traits,
            tags,
            creator: label(item.creator),
            world: label(item.world),
            status: item.status,
        });
        for (const tag of tags) counts.set(tag, (counts.get(tag) || 0) + 1);
    }
    if (local && !index.size) throw Error('No cards');
    return { packed, index, counts };
}

// Keys reduce casual exposure in a personal build. Never publish that file.
export async function avatarKey(name) {
    const bytes = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(name));
    return Array.from(new Uint8Array(bytes), (n) => n.toString(16).padStart(2, '0')).join('');
}
export async function describeFavorites(ranked, catalog) {
    if (!catalog?.index.size || !ranked.length) return null;
    const matched = [];
    for (const card of ranked) {
        const key = catalog.packed ? await avatarKey(card.avatar) : card.avatar;
        const row = catalog.index.get(key);
        if (row) matched.push({ ...row, avatar: card.avatar });
    }
    if (!matched.length) return null;
    const top = matched.find((row) => row.avatar === ranked[0].avatar);
    const tag = top && [...clues].find((t) => top.tags.includes(t));
    const hint = tag ? { tag, matches: catalog.counts.get(tag), total: catalog.index.size } : null;
    const taste = affinity(ranked, { schema: 1, cards: matched }, { preview: true });
    return { hint, taste, matched: matched.length, draft: matched.some((row) => row.status === 'pending') };
}
