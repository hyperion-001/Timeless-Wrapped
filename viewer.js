import { createMotion } from './motion.js';
import { portraitPath } from './affinity.js';
import { preview } from './keepsake.js';
export const sample = {
    demo: true,
    zone: 'America/Chicago',
    through: 'Dec 29, 2026',
    words: 184729,
    replies: 4829,
    longest: 2381,
    days: 214,
    streak: 42,
    month: 9,
    hour: 2,
    cards: 4,
    type: 'The Nightingale',
    months: [215, 219, 331, 467, 362, 385, 374, 408, 490, 687, 518, 373],
    ranked: ['Marquis', 'Selene', 'Cassian', 'Iris'].map((name, i) => ({
        name,
        replies: [1842, 1286, 942, 759][i],
        avatar: name + '.png',
        days: [127, 86, 63, 38][i],
    })),
};

const shell = `<div id="stage">
<canvas id="field" aria-hidden="true"></canvas>
<div id="shade"></div>
<header>
<div class="logo">TIMELESS<span>TAVERN</span></div>
<div class="tools"><span class="date"></span><button id="motion" aria-label="Pause motion"></button><button class="close" aria-label="Close Wrapped">×</button></div></div>
</header>
<main aria-label="Year in review"></main>
<footer><div class="footrow"><button class="label" title="Chapters" aria-label="Choose a chapter"><svg width="15" height="15" viewBox="0 0 15 15" fill="none" stroke="currentColor"><path d="M1 1h5v5H1zM9 1h5v5H9zM1 9h5v5H1zM9 9h5v5H9z"/></svg><span class="counter"></span></button>
<div class="arrows"><button id="prev" aria-label="Previous chapter"></button><button id="next" aria-label="Next chapter"></button></div></div>
<nav aria-label="Select chapter"></nav></footer>
<dialog><div class="row"><strong>Your 2026</strong><button aria-label="Close menu">×</button></div><div class="links"></div><small></small></dialog>
</div>
`;
const arrow =
    '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>';

const n = (x) => x.toLocaleString('en-US');
const plural = (num, word) => word + (num === 1 ? '' : 's');
function node(tag, cls = '', text = '') {
    const el = document.createElement(tag);
    el.className = cls;
    el.textContent = text;
    return el;
}
function portrait(card, i, demo, signal, cache) {
    const frame = node('span', 'face', demo ? '' : Array.from(card.name.trim())[0] || '?');
    if (demo) {
        frame.style.setProperty('--x', (100 * i) / 3 + '%');
        return frame;
    }
    const path = portraitPath(card.avatar);
    if (!path) return frame;
    if (!cache.has(path)) {
        cache.set(
            path,
            (async () => {
                const response = await fetch(path, {
                    signal,
                    mode: 'same-origin',
                    credentials: 'same-origin',
                    redirect: 'error',
                    cache: 'no-store',
                    referrerPolicy: 'no-referrer',
                });
                if (
                    !response.ok ||
                    !/^image\/(png|jpeg|webp|avif|gif)(;|$)/i.test(response.headers.get('content-type'))
                )
                    return;
                const blob = await response.blob();
                if (signal.aborted || blob.size > 8 * 1024 * 1024) return;
                const url = URL.createObjectURL(blob);
                signal.addEventListener('abort', () => URL.revokeObjectURL(url), { once: true });
                return url;
            })().catch(() => undefined),
        );
    }
    cache.get(path).then((url) => {
        if (!url || !frame.isConnected || signal.aborted) return;
        const img = node('img');
        img.alt = '';
        img.onload = () => {
            if (frame.isConnected) frame.replaceChildren(img);
        };
        img.src = url;
    });
    return frame;
}
const demoLines = [
    'Oh, I get it. I’d have started another argument just to see that smirk.',
    'I think she knew exactly what you were gonna say. She just wanted to hear you say it.',
    'I vote we give him another chapter. I wanna see what it takes to make him laugh.',
    'See, I’d trust her with a secret. Maybe not ours.',
];

const asides = [
    'Ok, I can see why we kept coming back. Should we sneak in one more reply?',
    'I was hoping we’d see this face again.',
    'I vote we give this one another chapter. I wanna see what happens.',
    'Between us, I’d have stayed up a little later too.',
    'We’re leaving this tab open, right?',
];
const whispers = {
    Banter: 'Ok, just between us. Who’s the most fun to argue with?',
    Tsundere: 'Oh, I know. We’re still pretending they don’t like us.',
    'Slow Burn': 'I’m in no hurry either. But if their hands brush one more time…',
    Vampire: 'Let’s just say I’d make an exception to the whole “don’t invite strangers in” thing.',
    Protective: 'We could probably get home just fine on our own. But why would we?',
    Guarded: 'I bet we can get them to tell us one more thing.',
    'Enemies to Lovers': 'Look, if they need to keep arguing at that distance, I say we let them.',
};
sample.catalog = { hint: { tag: 'Banter', matches: 25, total: 149 } };
export function showStory(root, s, close, art, signal = new AbortController().signal) {
    const book = node('section', 'book');
    book.tabIndex = -1;
    book.innerHTML = shell;
    root.replaceChildren(book);
    const $ = (q) => book.querySelector(q),
        all = (q) => book.querySelectorAll(q);
    const stage = $('#stage'),
        menu = $('dialog'),
        page = $('main'),
        pause = $('#motion');
    const people = s.ranked,
        cache = new Map(),
        motion = createMotion(stage, $('#field'), s.hour);
    const names = [
        'Your year',
        'Your writing',
        'After hours',
        'A little hint',
        s.single ? 'Your character' : 'Your favorites',
        'One last thing',
    ];
    const actions = [
        'Open my year',
        'See my peak hour',
        'Give me a hint',
        s.single ? 'See my character' : 'Reveal my favorite',
        'One last thing',
        'Play it again',
    ];
    const type = s.single ? 'One on One' : s.type;
    let scene = 0,
        who = 0,
        time = 0;
    if (s.demo) book.style.setProperty('--pic', 'url("' + art.faces + '")');
    if (close) $('.close').onclick = close;
    else $('.close').remove();
    $('.date').textContent = s.demo ? 'Demo / 2026' : s.single ? 'One character / 2026' : '2026';
    const details = $('dialog>small');
    const month = new Date(2026, s.month, 1).toLocaleString('en-US', { month: 'long' });
    const lines = [
        type + ' · ' + n(s.cards) + ' ' + plural(s.cards, 'character'),
        'Longest streak · ' + s.streak + ' ' + plural(s.streak, 'day'),
        'Longest reply · ' + n(s.longest) + ' words',
        'Busiest month · ' + month,
    ];
    if (s.catalog && !s.demo) {
        const { matched, draft, taste } = s.catalog;
        lines.push(
            (draft ? 'Draft tags' : 'Tags') + ' · ' + matched + ' of ' + people.length + ' favorites matched',
        );
        for (const key of ['trait', 'tag', 'creator', 'world']) {
            const win = taste?.[key];
            if (win && !(key === 'tag' && win.tag === taste.trait?.tag))
                lines.push('Top ' + key + ' · ' + win.tag + ' (' + win.count + ' of ' + matched + ')');
        }
    }
    if (!s.demo)
        lines.push(
            s.files + ' files · ' + s.unavailable + ' unavailable folders',
            s.copies + ' duplicates · ' + s.imports + ' imports · ' + s.ambiguous + ' unclear dates skipped',
        );
    else lines.push('Fictional activity and portraits');
    lines.push('Through ' + s.through + ' · ' + s.zone);
    details.textContent = lines.join('\n');
    let paused = matchMedia('(prefers-reduced-motion: reduce)').matches,
        last = 0,
        request = 0;
    const icon = () => {
        pause.setAttribute('aria-label', paused ? 'Play motion' : 'Pause motion');
        pause.innerHTML =
            '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">' +
            (paused ? '<path d="M4 2L14 8 4 14Z"/>' : '<path d="M4 2h2v12H4zm6 0h2v12h-2z"/>') +
            '</svg>';
    };
    function animate(el, frames, ms = 650, delay = 0) {
        if (!paused)
            el.animate(frames, {
                duration: ms,
                delay,
                fill: 'backwards',
                easing: 'cubic-bezier(.2,.65,.25,1)',
            });
    }
    function fitTitle() {
        const title = $('h1');
        if (!title || !title.isConnected) return;
        title.style.fontSize = '';
        if (scene === 0) return;
        const limit = $('.copy').clientWidth;
        if (!limit) return;
        const px = parseFloat(getComputedStyle(title).fontSize);
        if (title.scrollWidth > limit)
            title.style.fontSize = Math.max(20, Math.floor((px * limit) / title.scrollWidth) - 1) + 'px';
    }
    function bio() {
        const { name, days, replies } = people[who];
        $('.eyebrow').textContent =
            'No. 0' +
            (who + 1) +
            '  /  ' +
            (s.single ? 'Your character' : who ? 'Your favorites' : 'Most visited');
        $('h1').textContent = name;
        $('h1').title = name;
        $('.metrics').innerHTML =
            '<span><b>' +
            n(days) +
            '</b> ' +
            plural(days, 'day') +
            ' together</span><i></i><span><b>' +
            n(replies) +
            '</b> ' +
            (replies === 1 ? 'reply' : 'replies') +
            '</span>';
        $('.quip').textContent = s.demo
            ? demoLines[who]
            : who === 0 && s.catalog?.hint?.tag === 'Banter'
              ? 'Oh, I get it. I’d have started another argument too.'
              : !who && days === 1
                ? 'One day in and I already wanna know what happens next.'
                : asides[who];
        const trend = s.catalog?.taste?.tag;
        if (!who && !s.demo && trend && trend.avatars.includes(people[0].avatar)) {
            $('.quip').textContent =
                'Ok, ' +
                trend.count +
                ' of your top ' +
                people.length +
                ' have the “' +
                trend.tag +
                '” tag. I think we have a type.';
        }
        all('.pick').forEach((el, i) => el.setAttribute('aria-pressed', who === i));
        all('.card').forEach((card, i) => {
            let off = (i - who + people.length) % people.length;
            if (off > people.length / 2) off -= people.length;
            const dist = Math.abs(off);
            card.style.cssText =
                '--angle:' +
                Math.sign(off) * [0, 13, 18][dist] +
                'deg;--scale:' +
                [1, 0.91, 0.81][dist] +
                ';--dx:' +
                Math.sign(off) * [0, 52, 54][dist] +
                '%;--dy:' +
                [0, 4, 9][dist] +
                '%;--light:' +
                [1, 0.78, 0.44][dist] +
                ';z-index:' +
                [5, 3, 1][dist];
            card.setAttribute('aria-pressed', i === who);
            card.classList.remove('lift');
        });
        fitTitle();
    }
    function select(i) {
        if (i === who) {
            $('.card[aria-pressed=true]').classList.toggle('lift');
            return;
        }
        who = i;
        bio();
        animate(
            $('h1'),
            [
                { opacity: 0.1, transform: 'translateY(12px)' },
                { opacity: 1, transform: 'none' },
            ],
            470,
        );
    }
    function cast() {
        page.innerHTML =
            '<div class="deck"></div><div class="copy"><div class="eyebrow"></div><h1></h1><div class="metrics"></div><div class="picks"></div>' +
            speech +
            '</div>';
        people.forEach((card, i) => {
            const button = node('button', 'card');
            button.setAttribute('aria-label', card.name + ' card');
            const badge = node('span', 'badge');
            badge.append(node('span', '', card.name), node('i'));
            button.append(
                portrait(card, i, s.demo, signal, cache),
                node('span', 'serial', '0' + (i + 1)),
                badge,
            );
            button.onclick = () => select(i);
            $('.deck').append(button);
            if (people.length > 1) {
                const pick = node('button', 'pick');
                pick.setAttribute('aria-label', 'Show ' + card.name);
                pick.append(portrait(card, i, s.demo, signal, cache));
                pick.onclick = button.onclick;
                $('.picks').append(pick);
            }
        });
        bio();
    }
    const speech =
        '<div class="aside"><span class="speaker">Hype</span><p class="quip" aria-live="polite"></p></div>';
    function drawUI() {
        book.dataset.scene = [0, 1, 0, 1, 3, 0][scene];
        book.dataset.step = scene;
        $('.label').title = names[scene] + ' · Chapters';
        $('.counter').innerHTML = '0' + (scene + 1) + ' <i>/ 06</i>';
        all('nav button').forEach((e, i) => e.setAttribute('aria-current', i === scene));
        all('.links button').forEach((e, i) => e.classList.toggle('active', i === scene));
        $('#next').innerHTML = '<span>' + actions[scene] + '</span>' + arrow;
        $('#prev').disabled = scene === 0;
        const copy = (label, title, line, metrics = '') => {
            page.innerHTML =
                '<div class="copy"><div class="eyebrow"></div><h1>' +
                title +
                '</h1>' +
                (metrics ? '<div class="metrics">' + metrics + '</div>' : '') +
                speech +
                '</div>';
            $('.eyebrow').textContent = label;
            $('.quip').textContent = line;
        };
        if (scene === 0) {
            copy(
                s.single ? 'Your 2026 with one character' : 'Your 2026 in roleplay',
                'Timeless<em>Wrapped</em>',
                'Ok, come here a sec. I wanna show you something.',
            );
        } else if (scene === 1) {
            copy(
                'Words you wrote',
                n(s.words),
                s.words >= 40000
                    ? 'Listen, if anybody asks, we spent the year working on a novel.'
                    : 'I’ll let you in on a little secret. I always wanna know what you write next.',
                '<span><b>' +
                    n(s.replies) +
                    '</b> ' +
                    (s.replies === 1 ? 'reply' : 'replies') +
                    '</span><i></i><span><b>' +
                    s.days +
                    '</b> writing ' +
                    plural(s.days, 'day') +
                    '</span>',
            );
            $('h1').className = 'metal';
        } else if (scene === 2) {
            copy(
                'Your busiest hour',
                (s.hour % 12 || 12) + ':00 <small>' + (s.hour < 12 ? 'AM' : 'PM') + '</small>',
                s.hour < 5 || s.hour > 21
                    ? 'See? We even kept regular office hours.'
                    : 'Oh good, you’re here. I was just about to get to the interesting part.',
            );
        } else if (scene === 3) {
            const hint = s.catalog?.hint,
                days = people[0].days;
            if (hint) {
                copy(
                    s.single ? 'A clue from your character' : 'A hint about your favorite',
                    '',
                    whispers[hint.tag] || 'I have a feeling we’re thinking of the same person.',
                    '<span><b>' +
                        hint.matches +
                        '</b> of ' +
                        hint.total +
                        ' cards ' +
                        (hint.matches === 1 ? 'has' : 'have') +
                        ' this tag</span>',
                );
                $('h1').textContent = hint.tag;
            } else {
                copy(
                    s.single ? 'Time together' : 'A hint about your favorite',
                    days + ' ' + plural(days, 'day'),
                    s.single
                        ? 'I think it’s time we gave our costar a proper entrance.'
                        : 'Got a name in mind? Let’s see if I’m thinking of the same one.',
                    '<span>Writing with one character</span>',
                );
            }
            $('h1').className = 'metal';
            if (s.single) $('.quip').textContent = 'I think it’s time we gave our costar a proper entrance.';
        } else if (scene === 4) cast();
        else {
            copy(
                'Days you wrote here',
                s.days + ' <small>' + plural(s.days, 'day') + '</small>',
                s.days > 1
                    ? 'I’m really glad you spent that much of your year here with us. Same time tomorrow?'
                    : 'I’m really glad you found us. Same time tomorrow?',
            );
            const links = node('div', 'endlinks'),
                save = node('button', '', 'Preview keepsake'),
                support = node('a', '', 'Support me ↗');
            support.href = 'https://ko-fi.com/hype';
            support.target = '_blank';
            support.rel = 'noopener noreferrer';
            support.referrerPolicy = 'no-referrer';
            support.setAttribute('aria-label', 'Support me on Ko-fi (opens in a new tab)');
            save.onclick = () => preview(book, s, type, run);
            links.append(save, support);
            $('.copy').append(links);
        }
        fitTitle();
        for (const [j, el] of [...all('.copy > *')].entries()) {
            animate(
                el,
                [
                    { opacity: 0, transform: 'translateY(18px)' },
                    { opacity: 1, transform: 'none' },
                ],
                620,
                j * 87 + 70,
            );
        }
        if (scene === 4)
            animate(
                $('.deck'),
                [
                    { opacity: 0, transform: 'translate(-50%,-42%) scale(.86)' },
                    { opacity: 1, transform: 'translate(-50%,-50%)' },
                ],
                850,
            );
    }
    function go(i) {
        if (i < 0) return;
        const next = i % 6;
        if (menu.open) menu.close();
        if (next === scene) {
            if (!paused) motion.scatter(time);
            return;
        }
        if (next === 0 || (next === 4 && scene === 3)) who = 0;
        scene = next;
        motion.change(scene, time, paused);
        drawUI();
        motion.paint(time);
    }
    function toggle() {
        paused = !paused;
        icon();
        book.classList.toggle('still', paused);
        if (paused) {
            book.getAnimations({ subtree: true }).forEach((a) => a.finish());
            motion.change(scene, time, true);
            motion.paint(time);
        } else {
            last = 0;
            run();
        }
    }
    function stopped() {
        return signal.aborted || paused || document.hidden || book.querySelector('dialog[open]');
    }
    function tick(now) {
        request = 0;
        if (stopped()) return;
        if (!last) last = now;
        const dt = now - last;
        if (dt >= 1000 / 37) {
            time += Math.min(0.09, dt * 0.001);
            last = now;
            motion.paint(time);
        }
        run();
    }
    function run() {
        if (!request && !stopped()) request = requestAnimationFrame(tick);
    }
    $('#prev').innerHTML = arrow.replace('viewBox', 'style="transform:rotate(180deg)" viewBox');
    $('#next').innerHTML = arrow;
    $('#prev').onclick = () => go(scene - 1);
    $('#next').onclick = () => go(scene + 1);
    pause.onclick = toggle;
    $('.label').onclick = () => menu.showModal();
    menu.querySelector('button').onclick = () => menu.close();
    menu.onclose = () => {
        last = 0;
        run();
    };
    menu.onclick = (e) => {
        if (e.target === menu) menu.close();
    };
    names.forEach((name, i) => {
        const b = document.createElement('button');
        b.setAttribute('aria-label', name);
        b.title = name;
        b.onclick = () => go(i);
        $('nav').append(b);
        const item = document.createElement('button');
        item.innerHTML = '<small>0' + (i + 1) + '</small>' + name;
        item.onclick = () => go(i);
        $('.links').append(item);
    });
    stage.addEventListener('pointermove', (e) => {
        if (!paused) motion.pointer(e.clientX, e.clientY);
    });
    stage.addEventListener('click', (e) => {
        if (!e.target.closest('button,dialog,a') && !paused) motion.scatter(time);
    });
    let start;
    stage.addEventListener(
        'touchstart',
        (e) => {
            start = e.touches.length === 1 && !e.target.closest('dialog,a') ? e.touches[0] : null;
        },
        { passive: true },
    );
    stage.addEventListener('touchend', (e) => {
        if (!start || menu.open) return;
        let dx = e.changedTouches[0].clientX - start.clientX,
            dy = e.changedTouches[0].clientY - start.clientY;
        if (Math.abs(dx) > 52 && Math.abs(dx) > Math.abs(dy) * 1.6) go(scene + (dx < 0 ? 1 : -1));
        start = null;
    });
    book.addEventListener('keydown', (e) => {
        if (book.querySelector('dialog[open]')) return;
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') go(scene + (e.key === 'ArrowLeft' ? -1 : 1));
        if (e.key >= '1' && e.key <= '6') go(+e.key - 1);
        if (e.key === 'Enter' && e.target === book) go(scene + 1);
        if (e.key === ' ' && e.target === book) {
            e.preventDefault();
            toggle();
        }
    });
    const resize = () => {
        if (!signal.aborted) {
            motion.fit();
            fitTitle();
            motion.paint(time);
        }
    };
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    signal.addEventListener(
        'abort',
        () => {
            cancelAnimationFrame(request);
            observer.disconnect();
            cache.clear();
        },
        { once: true },
    );
    document.addEventListener(
        'visibilitychange',
        () => {
            last = 0;
            run();
        },
        { signal },
    );
    book.classList.toggle('still', paused);
    motion.fit();
    icon();
    drawUI();
    motion.paint(time);
    run();
    document.fonts.ready.then(() => {
        if (!signal.aborted) fitTitle();
    });
    book.focus({ preventScroll: true });
}
