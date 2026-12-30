import { createYear } from './core.js';

const safeName = s => typeof s === 'string' && s && !/[\\/\0]/.test(s) && !['.','..'].includes(s);
const maxBody = 16 * 1024 * 1024;
async function request(url, headers, signal, data, send) {
    signal.throwIfAborted();
    const res = await send(url, { method: data ? 'POST':'GET', headers, signal, mode:'same-origin',
        credentials:'same-origin', cache:'no-store', redirect:'error', referrerPolicy:'no-referrer',
        ...(data && {body:JSON.stringify(data)}) });
    if (!res.ok || !res.headers.get('content-type')?.includes('application/json')) throw Error('Read failed');
    const stream = res.body.getReader();
    const decoder = new TextDecoder();
    let total=0, json='';
    while (true) {
        const {value,done} = await stream.read();
        if (done) break;
        total += value.byteLength;
        if (total > maxBody) { await stream.cancel(); throw Error('Chat too large'); }
        json += decoder.decode(value,{stream:true});
    }
    return JSON.parse(json + decoder.decode());
}

// Private pilot. All calls are same-origin and use ST's existing logged-in session.
export async function scan(context, single, signal, progress, send = globalThis.fetch) {
    const cards = single ? [context.characters[context.characterId]] : Object.values(context.characters);
    const unique = new Map();
    for (const c of cards) {
        if (safeName(c?.avatar) && c.avatar.endsWith('.png') && safeName(c.avatar.slice(0,-4)))
            unique.set(c.avatar, c.name);
    }
    if (!unique.size || unique.size > 1000) throw Error('Card selection unavailable');
    const headers = context.getRequestHeaders();
    const read = (route, data) => request(route,headers,signal,data,send);
    const account = async () => (await read('/api/users/me')).handle;
    const initial = await account();
    if (typeof initial !== 'string' || !initial) throw Error('Missing session');
    const year = createYear();
    let files=0, checked=0, unavailable=0, imports=0;
    for (const [avatar_url,name] of unique) {
        progress(++checked,unique.size,files);
        const list = await read('/api/characters/chats',{avatar_url,simple:true});
        if (list?.error === true) { unavailable++; continue; }
        if (!Array.isArray(list)) throw Error('Invalid listing');
        const add = year.beginCard(name,avatar_url);
        for (const {file_id,file_name} of list) {
            if (!safeName(file_id) || file_name !== file_id+'.jsonl') throw Error('Invalid listing');
            if (/\bimported(?:\s*\(\d+\))?$/i.test(file_id)) { imports++; continue; }
            if (files >= 1500) throw Error('Pilot limit');
            const rows = await read('/api/chats/get',{avatar_url,file_name:file_id});
            if (!Array.isArray(rows) || !rows.length) throw Error('Missing chat');
            add(rows);
            progress(checked,unique.size,++files);
        }
    }
    if (await account() !== initial) throw Error('Account changed');
    signal.throwIfAborted();
    return {...year.finish(),files,unavailable,imports,single};
}
