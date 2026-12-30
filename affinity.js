// Only approved rows, matched by exact avatar key. Never infer from member prose.
export function affinity(ranked, catalog) {
    if (catalog?.schema!==1 || !Array.isArray(catalog.cards)) return null;
    const index=new Map();
    for (const row of catalog.cards) {
        if (typeof row?.avatar !== 'string') continue;
        index.set(row.avatar, index.has(row.avatar) || row.status!=='approved' ? null : row);
    }
    const matched=[...new Set(ranked.map(c=>index.get(c.avatar)).filter(Boolean))];
    if(matched.length<3 || matched.length/ranked.length<.6) return null;
    function most(key) {
        const counts=new Map();
        for(const row of matched) {
            const values=key==='traits' ? row.traits : [row[key]];
            if(!Array.isArray(values)) continue;
            for(const tag of new Set(values)) {
                if(typeof tag!=='string'||!tag.trim()||tag.length>60) continue;
                counts.set(tag,(counts.get(tag)||0)+1);
            }
        }
        const [a,b]=[...counts].sort((x,y)=>y[1]-x[1]);
        if (!a || a[1]<2 || a[1]===b?.[1]) return null;
        const avatars=matched.filter(row=>key==='traits' ? Array.isArray(row.traits) && row.traits.includes(a[0]) : row[key]===a[0])
            .map(row=>row.avatar);
        return {tag:a[0],count:a[1],avatars};
    }
    const trait=most('traits'), world=most('world'), creator=most('creator');
    return trait||world||creator ? {trait,world,creator,matched:matched.length}:null;
}

export function portraitPath(avatar) {
    if(typeof avatar!=='string' || !/^[^/\\\x00-\x1f]+\.png$/.test(avatar)) return null;
    return '/thumbnail?type=avatar&file='+encodeURIComponent(avatar);
}
