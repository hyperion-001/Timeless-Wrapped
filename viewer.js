import { animateFigure, drawFigure } from './motion.js';
import { portraitPath, affinity } from './affinity.js';

export const sample = {
    demo:true, zone:'America/Chicago', through:'Dec 29, 2026', words:184729, replies:4829, longest:2381,
    days:214, streak:42, month:9, hour:2, cards:37, type:'The Nightingale',
    months:[215,219,331,467,362,385,374,408,490,687,518,373],
    ranked:['Marquis','Selene','Cassian','Iris'].map((name,i)=>({name,avatar:name+'.png',days:[127,86,63,38][i]}))
};
sample.taste=affinity(sample.ranked,{schema:1,cards:sample.ranked.map(({avatar},i)=>({
    avatar,status:'approved',creator:['Hype','Mira','Hype','Hype'][i],
    world:['After Hours','After Hours','Vesper','After Hours'][i],
    traits:[i===3?'Flirt':'Tsundere']
}))});
const types = {
    'The Nightingale':['Night Owl','At least 30% of your replies landed between midnight and five.','You did go to bed. You just took the whole cast with you.',1],
    'The Visitor':['The Tease','A little taste of the Tavern.','You showed up, caused a little tension, and left us on read.',3],
    'The Novelist':['The Novelist','You averaged at least 150 words a reply.','They smirked. You wrote three paragraphs about what it did to you.',0],
    'The Devoted':['Down Bad','One favorite on at least 65% of your writing days.','I could offer you the whole menu. You’d still order the usual.',3],
    'The Wanderer':['The Collector','At least twelve characters made the cut.','You have a type. Several, actually.',2],
    'The Chronicler':['Slow Burn','Seven or more writing days. Twenty or more replies.','At this rate, their hands might touch by February.',0],
};
const n=v=>v.toLocaleString('en-US');
const days=v=>n(v)+(v===1?' day':' days');
const months='January February March April May June July August September October November December'.split(' ');
const node=(tag,cls='',text)=>{
    const e=document.createElement(tag);
    e.className=cls;
    if(text!==undefined)e.textContent=text;
    return e;
};
function counter(el,target,still) {
    if(still) return;
    const t0=performance.now();
    function tick(t){
        if(!el.isConnected) return;
        const p=Math.max(0,Math.min(1,(t-t0)/840));
        el.textContent=n(Math.round(target*(1-(1-p)**4)));
        if(p<1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
}
function portrait(card,i,art,demo,signal,cache){
    const frame=node('div','portrait');
    frame.textContent=card.name.slice(0,1);
    if(demo){
        frame.textContent='';
        const pic=node('div','demoFace');
        frame.append(pic);
        pic.style.backgroundImage='url("'+art.faces+'")';
        pic.style.backgroundSize='400% auto';
        pic.style.backgroundPosition=(i*100/3)+'% 36%';
        return frame;
    }
    const path=portraitPath(card.avatar);
    if(!path) return frame;
    if(!cache.has(path)){
        cache.set(path,(async()=>{
            const response=await fetch(path,{signal,mode:'same-origin',credentials:'same-origin',
                redirect:'error',cache:'no-store',referrerPolicy:'no-referrer'});
            if(!response.ok || !/^image\/(png|jpeg|webp|avif|gif)(;|$)/i.test(response.headers.get('content-type'))) return;
            const blob=await response.blob();
            if(signal.aborted || blob.size>8*1024*1024) return;
            const url=URL.createObjectURL(blob);
            signal.addEventListener('abort',()=>URL.revokeObjectURL(url),{once:true});
            return url;
        })().catch(()=>undefined));
    }
    cache.get(path).then(url=>{
        if(!url || !frame.isConnected || signal.aborted) return;
        const img=node('img');
        img.alt='';
        img.onload=()=>{if(frame.isConnected) frame.replaceChildren(img);};
        img.src=url;
    });
    return frame;
}
export function showStory(root,s,close,art,signal=new AbortController().signal) {
    const type=s.single?['One on One','Just the two of you.','I’ll give you some privacy.',3]:types[s.type];
    const chapters=['Cover','In your own words','Your favorite hour','Familiar faces',...(s.taste?['Your type']:[]),'Your archetype','Keepsake'];
    const book=node('div','book'), cache=new Map();
    book.innerHTML='<header><strong>TIMELESS <span>TAVERN</span></strong><button class="info"></button></header><main aria-live="polite"></main><footer><button class="prev round" aria-label="Previous page">←</button><nav aria-label="Chapters"></nav><button class="next round" aria-label="Next page">→</button></footer>';
    root.append(book);
    const pick=sel=>book.querySelector(sel);
    const main=pick('main'), info=pick('.info'), next=pick('.next'), prev=pick('.prev');
    let page=0, selected=0, details=false, start;
    const last=chapters.length-1;
    const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(close){
        const x=node('button','close','×');
        x.setAttribute('aria-label','Close Wrapped');
        x.onclick=close;
        pick('header').append(x);
    }
    function go(i){
        if(i<0 || i>last)return;
        book.style.setProperty('--side',i>page?'1':'-1');
        page=i;
        details=false;
        render();
    }
    chapters.forEach((title,i)=>{
        const b=node('button','step');
        b.title=title;
        b.setAttribute('aria-label',title);
        b.onclick=()=>go(i);
        pick('nav').append(b);
    });
    prev.onclick=()=>go(page-1);
    next.onclick=()=>go(page===last?0:page+1);
    info.onclick=()=>{details=!details; render();};
    book.tabIndex=-1;
    book.onkeydown=e=>{
        e.stopPropagation();
        if(e.key==='Escape'&&details){e.preventDefault();info.click();}
        if(details) return;
        if(e.key==='ArrowRight') next.click();
        if(e.key==='ArrowLeft') prev.click();
        if(e.key==='Home') go(0);
        if(e.key==='End') go(last);
    };
    main.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null;};
    main.ontouchend=e=>{
        if(!start || details)return;
        const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
        if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.6)go(page+(dx<0?1:-1));
        start=null;
    };
    function render(){
        const k=details?7:page+(!s.taste&&page>=4?1:0);
        info.textContent=details?'Back ×':(s.demo?'Demo':s.single?'One card':'Stats')+'  ⓘ';
        prev.disabled=!page;
        next.textContent=page===last?'↺':'→';
        next.setAttribute('aria-label',page===last?'Start over':'Next page');
        pick('footer').hidden=details;
        pick('nav').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-current',String(i===page)));
        const visual=node('div','visual'), panel=node('section','copy');
        main.className='p'+k;
        main.replaceChildren(visual,panel);
        book.scrollTop=0;
        const add=(tag,cls,val)=>{const e=node(tag,cls,val);panel.append(e);return e;};
        const title=v=>add('h1','',v);
        const tag=v=>add('div','tag',v);
        const sub=v=>add('p','sub',v);
        const line=v=>{
            const e=add('p','familiar');

            e.append(node('span','',v));
        };
        const pair=(a,b)=>{
            const e=add('div','pair');
            e.append(node('span','',a),node('b','',b));
        };
        const action=(v,f)=>{const e=add('button','action',v);e.onclick=f;};
        if(k===4){
            const triptych=node('div','triptych');
            const lead=s.taste.trait||s.taste.world||s.taste.creator;
            for(const avatar of lead.avatars.slice(0,3)){
                const i=s.ranked.findIndex(card=>card.avatar===avatar);
                if(i>=0) triptych.append(portrait(s.ranked[i],i,art,s.demo,signal,cache));
            }
            visual.append(triptych);
        } else if(k!==3) animateFigure(visual,k,still,s.hour);
        if(k===0){
            tag('2026   /   Your year in RP');
            title('Timeless').append(node('em','','Wrapped'));
            line('I remember who kept you up. Do you?');
            action('Open your year   →',()=>{go(1);book.focus();});
        }else if(k===1){
            tag('You wrote');
            const count=title(n(s.words));
            counter(count,s.words,still);
            sub('words in '+n(s.replies)+' replies.');
            pair('Longest reply',n(s.longest)+' words');
            line(s.words>150000?'Two novels, darling. And you’re still waiting for them to make the first move.':'“I’ll keep it short.” I love it when you lie to me.');
        }else if(k===2){
            tag('Your peak hour');
            title((s.hour%12||12)+':00').append(node('em','',(s.hour<12?' AM':' PM')));
            const chart=add('div','months');
            s.months.forEach((v,i)=>{
                const bar=node('div',i===s.month?'peak':'');
                bar.style.setProperty('--h',Math.round(100*v/Math.max(...s.months))+'%');
                bar.style.setProperty('--i',i);
                bar.title=months[i]+' · '+n(v);
                bar.append(node('span','',months[i][0]));
                chart.append(bar);
            });
            pair('Busiest month',months[s.month]);
            pair('Longest streak',days(s.streak));
            line(s.hour<5?'You said “goodnight” to the group chat and opened the Tavern, didn’t you?':'I think we both know what that “meeting” was.');
        }else if(k===3){
            const cards=s.ranked, active=cards[selected];
            const deck=node('div','deck');
            visual.append(deck);
            deck.append(portrait(active,selected,art,s.demo,signal,cache));
            tag('No. 0'+(selected+1)+'   /   '+(selected?'The lineup':s.single?'Your plus one':'Most visited'));
            const name=title(active.name);
            if(active.name.length>10) name.className='long';
            sub(days(active.days)+' together.');
            if(cards.length>1){
                const rail=add('div','rail');
                cards.forEach((card,i)=>{
                    const b=node('button','pick');
                    b.setAttribute('aria-label',card.name+' · '+days(card.days));
                    b.setAttribute('aria-pressed',String(i===selected));
                    b.append(portrait(card,i,art,s.demo,signal,cache));
                    b.onclick=()=>{selected=i;render();main.querySelector('[aria-pressed=true]').focus({preventScroll:true});};
                    rail.append(b);
                });
            }
            line(selected?'Oh, there’s a whole roster. Do go on.':active.days>30?'At this point, just give them a key.':'I see the vision. I absolutely see it.');
        }else if(k===4){
            const a=s.taste, lead=a.trait||a.world||a.creator;
            tag(a.trait?'You have a type':a.world?'Your favorite world':'Creator crush');
            const h=title(lead.tag);
            if(lead.tag.length>10) h.className='long';
            sub(lead.count+' of your '+a.matched+' tagged favorites '+(a.trait?'share this trait.':a.world?'live here.':'come from this creator.'));
            if(a.world && lead!==a.world)pair('Shared world',a.world.tag);
            if(a.creator && lead!==a.creator)pair('Repeat creator',a.creator.tag);
            line(lead.tag==='Tsundere'?'“I can’t stand you.” And there you go, kicking your feet.':'Oh, it’s a pattern. I brought evidence.');
        }else if(k===5){
            tag(s.single?'Your private edition':'Your Tavern archetype');
            title(type[0]);
            sub(type[1]);
            line(type[2]);
        }else if(k===6){
            tag('The Redacted Edition');
            title('For the').append(node('em','','group chat.'));
            pair('Writing days',n(s.days));
            pair('Characters',n(s.cards));
            pair('Words',n(s.words));
            line('I left the names off. You’re welcome.');
            action('Preview & save   ↓',()=>preview(book,s,type[0]));
        }else{
            tag('About your numbers');
            title(s.demo?'Demo mode':'The fine print');
            sub(s.demo?'Fictional stats and portraits. No chats read.':(s.single?'One character. ':'Solo chats. ')+s.files+' files through '+s.through+' · '+s.zone+'.');
            sub('Favorites rank by distinct writing days. Word and reply counts are estimates. Edits, imports and copied branches can change them.');
            if(!s.demo)sub(s.copies+' repeated timestamps collapsed · '+s.ambiguous+' unclear dates · '+s.imports+' likely imports skipped · '+s.unavailable+' unavailable folders.');
            if(s.taste)sub('Patterns use shared labels among your top tagged characters. Each character gets one vote.');
        }
    }
    render();
    book.focus({preventScroll:true});
}

function preview(book,s,type){
    const sheet=node('dialog','sheet');
    sheet.setAttribute('aria-label','Redacted Edition');
    const canvas=node('canvas'),back=node('button','back','Back'),save=node('button','action','Save PNG');
    canvas.width=1080;canvas.height=1350;
    save.disabled=true;
    sheet.append(canvas,back,save);book.append(sheet);
    sheet.onclose=()=>sheet.remove();
    sheet.onkeydown=e=>e.stopPropagation();
    back.onclick=()=>sheet.close();
    sheet.showModal();
    const paint=async()=>{
        await document.fonts.ready;
        if(!sheet.open) return;
        const c=canvas.getContext('2d');
        const bg=c.createRadialGradient(540,500,35,540,500,900);
        bg.addColorStop(0,'#1a273a');bg.addColorStop(1,'#050810');
        c.fillStyle=bg;c.fillRect(0,0,1080,1350);
        c.save();c.translate(145,105);c.scale(.79,.79);drawFigure(c,0,0);c.restore();
        function ink(txt,y,size,color='#f7f9ff',x=540){
            c.fillStyle=color;c.font='700 '+size+'px QuickTT, sans-serif';
            c.textAlign='center';c.fillText(txt,x,y,980);
        }
        ink('TIMELESS TAVERN   /   WRAPPED  2026',100,34);
        ink(type,905,130);
        [n(s.days),n(s.cards),n(s.words)].forEach((v,i)=>{
            ink(v,1060,61,'#acc5ff',210+i*330);
            ink(['DAYS','CHARACTERS','WORDS'][i],1112,25,'#d9e2f9',210+i*330);
        });
        ink('THE REDACTED EDITION',1240,30);
        ink(s.demo?'FICTIONAL DEMO':(s.single?'ONE CHARACTER':'SOLO CHATS')+'  /  ESTIMATES THROUGH '+s.through.toUpperCase(),1296,22,'#adc2f6');
        save.disabled=false;
    };
    paint();
    save.onclick=()=>{
        const a=node('a');
        a.href=canvas.toDataURL('image/png');
        a.download='Quicksilver-2026'+(s.demo?'-Demo':'')+'.png';a.click();
    };
}
