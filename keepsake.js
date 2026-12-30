import { createMotion } from './motion.js';
export function preview(book, s, type, resume) {
    const n = (value) => value.toLocaleString('en-US');
    const node = (tag, cls = '', text = '') => {
        const e = document.createElement(tag);
        e.className = cls;
        e.textContent = text;
        return e;
    };
    const sheet = node('dialog', 'sheet');
    sheet.setAttribute('aria-label', 'Redacted Edition');
    const canvas = node('canvas'),
        back = node('button', 'back', 'Back'),
        save = node('button', 'action', 'Save PNG');
    canvas.width = 1080;
    canvas.height = 1350;
    save.disabled = true;
    sheet.append(canvas, back, save);
    book.append(sheet);
    sheet.onclose = () => {
        sheet.remove();
        resume();
    };
    sheet.onkeydown = (e) => e.stopPropagation();
    back.onclick = () => sheet.close();
    sheet.showModal();
    const paint = async () => {
        await document.fonts.ready;
        if (!sheet.open) return;
        const c = canvas.getContext('2d');
        const bg = c.createRadialGradient(540, 500, 35, 540, 500, 900);
        bg.addColorStop(0, '#1a273a');
        bg.addColorStop(1, '#050810');
        c.fillStyle = bg;
        c.fillRect(0, 0, 1080, 1350);
        const art = document.createElement('canvas');
        const motion = createMotion({ clientWidth: 780, clientHeight: 780 }, art, 0);
        motion.fit();
        motion.paint(1.2);
        c.drawImage(art, 150, 195, 780, 780);
        function ink(txt, y, size, color = '#f7f9ff', x = 540) {
            c.fillStyle = color;
            c.font = '700 ' + size + 'px QuickTT, sans-serif';
            c.textAlign = 'center';
            c.fillText(txt, x, y, 980);
        }
        ink('TIMELESS TAVERN   /   WRAPPED  2026', 100, 34);
        ink(type, 905, 130);
        [n(s.days), n(s.cards), n(s.words)].forEach((v, i) => {
            ink(v, 1060, 61, '#acc5ff', 210 + i * 330);
            ink(['DAYS', 'CHARACTERS', 'WORDS'][i], 1112, 25, '#d9e2f9', 210 + i * 330);
        });
        ink('THE REDACTED EDITION', 1240, 30);
        ink(
            s.demo
                ? 'FICTIONAL DEMO'
                : (s.single ? 'ONE CHARACTER' : 'SOLO CHATS') +
                      '  /  ESTIMATES THROUGH ' +
                      s.through.toUpperCase(),
            1296,
            22,
            '#adc2f6',
        );
        save.disabled = false;
    };
    paint();
    save.onclick = () => {
        const a = node('a');
        a.href = canvas.toDataURL('image/png');
        a.download = 'Timeless-2026' + (s.demo ? '-Demo' : '') + '.png';
        a.click();
    };
}
