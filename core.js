// Pure statistics, independent of SillyTavern. Only date keys survive across cards.
export function timestamp(value) {
    if (typeof value === 'number' && Number.isSafeInteger(value)) return value;
    if (typeof value !== 'string') return NaN;
    if (/^\d{13}$/.test(value)) return Number(value);
    const match = /^(\d{4}-\d\d-\d\d)T(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.exec(value);
    if (!match) return NaN;
    const calendar = Date.parse(match[1]);
    if (!Number.isFinite(calendar) || new Date(calendar).toISOString().slice(0,10) !== match[1]) return NaN;
    return Date.parse(value);
}

export function createYear({ zone = Intl.DateTimeFormat().resolvedOptions().timeZone, now = Date.now() } = {}) {
    const clock = new Intl.DateTimeFormat('en-CA', {
        timeZone: zone, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', hourCycle:'h23',
    });
    const dates = new Set(), hours = Array(24).fill(0), months = Array(12).fill(0), ranking = [];
    let replies = 0, words = 0, longest = 0, ambiguous = 0, copies = 0;
    function beginCard(label, avatar) {
        const seen = new Set(), days = new Set();
        const card = { ...(avatar && {avatar}), replies:0, name: String(label || 'Untitled').slice(0,80), days:0 };
        ranking.push(card);
        return function add(rows) {
            for (const row of rows) {
                if (row?.is_user !== true || row.is_system || typeof row.mes !== 'string' || !row.mes.trim()) continue;
                const t = timestamp(row.send_date);
                if (!Number.isFinite(t)) { ambiguous++; continue; }
                if (t > now || t < Date.UTC(2025,11,31) || t >= Date.UTC(2027,0,2)) continue;
                const {year,month,day,hour} = Object.fromEntries(clock.formatToParts(t).map(p=>[p.type,p.value]));
                if (year !== '2026') continue;
                // A copied branch usually retains the same instant. No text or content hash retained.
                if (seen.has(t)) { copies++; continue; }
                seen.add(t);
                const date = Date.UTC(2026, Number(month)-1, Number(day)) / 86400000;
                dates.add(date);
                days.add(date);
                card.days = days.size;
                card.replies++;
                hours[Number(hour)]++;
                months[Number(month)-1]++;
                replies++;
                const length = row.mes.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)?.length ?? 0;
                words += length;
                longest = Math.max(longest, length);
            }
        };
    }
    function finish() {
        let streak = 0, run = 0, prior;
        for (const d of [...dates].sort((a,b)=>a-b)) {
            run = d === prior + 1 ? run + 1 : 1;
            prior = d;
            streak = Math.max(streak,run);
        }
        const ranked = ranking.filter(c=>c.days).sort((a,b)=>b.days-a.days || a.name.localeCompare(b.name));
        const peak = a => a.indexOf(Math.max(...a));
        const late = hours.slice(0,5).reduce((a,b)=>a+b,0);
        const type = dates.size < 7 || replies < 20 ? 'The Visitor'
            : late >= replies * .30 ? 'The Nightingale'
            : words >= replies * 150 ? 'The Novelist'
            : ranked[0].days >= dates.size * .65 ? 'The Devoted'
            : ranked.length >= 12 ? 'The Wanderer' : 'The Chronicler';
        return { zone, replies, words, longest, days:dates.size, streak, months, month:peak(months),
            hour:peak(hours), type, ranked:ranked.slice(0,5), cards:ranked.length, ambiguous, copies,
            through:Number(clock.formatToParts(now).find(p=>p.type==='year').value)>2026 ? 'Dec 31, 2026'
                : new Intl.DateTimeFormat('en-US',{timeZone:zone,month:'short',day:'numeric',year:'numeric'}).format(now) };
    }
    return {beginCard,finish};
}
