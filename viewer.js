export const sample = {
    demo:true, zone:'America/Chicago', through:'Dec 29, 2026', words:184729, replies:4829, longest:2381,
    days:214, streak:42, month:9, hour:2, cards:37, type:'The Nightingale',
    months:[215,219,331,467,362,385,374,408,490,687,518,373],
    ranked:[{name:'Tristan',days:127},{name:'Lilith',days:86},{name:'Hyperion',days:63},{name:'Rowyn',days:44},{name:'Brennan',days:38}]
};
const types = {
    'The Nightingale':[4,'At least 30% of your replies arrived between midnight and five.','Somebody had to keep the moon company.'],
    'The Visitor':[0,'A few pages are enough to leave a mark.','There’s a chair by the fire with your name on it.'],
    'The Novelist':[1,'Your replies averaged at least 150 words.','The word “briefly” has filed a formal complaint.'],
    'The Devoted':[5,'One character was there on at least 65% of your writing days.','We kept your table for two.'],
    'The Wanderer':[2,'You wrote with at least twelve different characters.','You know every shortcut through this place.'],
    'The Chronicler':[1,'You kept coming back to put another scene on the page.','The ink never quite had time to dry.']
};
const num = n => n.toLocaleString('en-US');
const monthNames = 'January February March April May June July August September October November December'.split(' ');
const dayText = n => num(n)+(n===1?' day':' days');
const labels = ['Cover','In your own words','The witching hour','Familiar faces','Your archetype','Keepsake'];
const icon = '<svg viewBox="0 0 32 38" width="24" height="30" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M4 3h24M4 35h24M7 5c0 10 8 10 8 14S7 24 7 33M25 5c0 10-8 10-8 14s8 5 8 14M4 7v24M28 7v24"/><path fill="currentColor" stroke="none" d="M10 10h12l-6 6zM9 32h14l-7-6z"/><path d="M16 19v6" stroke-dasharray="1 2"/></svg>';
const ornament = '<div class="rule" aria-hidden="true">✦</div>';
const node = (tag,cls,value) => {
    const el=document.createElement(tag);
    el.className=cls;
    if(value!==undefined) el.textContent=value;
    return el;
};

export function showStory(root, stats, close, art) {
    const s=stats;
    let page=0, start, details=false;
    const layout=node('div','book');
    layout.innerHTML='<header><span class="brand">'+icon+'Timeless Tavern</span><button class="info"></button></header><main aria-live="polite"></main><footer><button class="prev" aria-label="Previous page">←</button><nav aria-label="Chapters"></nav><button class="next" aria-label="Next page">→</button></footer>';
    root.append(layout);
    const select=sel=>layout.querySelector(sel);
    const main=select('main'), next=select('.next'), prev=select('.prev'), info=select('.info');
    const mode=s.demo?'Demo':s.single?'One card':'Personal';
    const go=n=>{if(n>=0 && n<6){page=n; details=false; render();}};
    next.onclick=()=>go((page+1)%6);
    prev.onclick=()=>go(page-1);
    info.onclick=()=>{details=!details;render();};
    if(close){
        const x=node('button','close','×');
        x.setAttribute('aria-label','Close Wrapped');
        x.onclick=close;
        select('header').append(x);
    }
    labels.forEach((l,i)=>{
        const button=node('button','step');
        button.setAttribute('aria-label',l);
        button.title=l;
        button.onclick=()=>go(i);
        select('nav').append(button);
    });
    layout.tabIndex=-1;
    layout.onkeydown=e=>{
        e.stopPropagation();
        if(e.key==='Escape' && details){e.preventDefault();info.click();}
        if(details) return;
        if(e.key==='ArrowRight') next.click();
        if(e.key==='ArrowLeft') prev.click();
        if(e.key==='Home') go(0);
        if(e.key==='End') go(5);
    };
    main.ontouchstart=e=>{start=e.touches.length===1?e.touches[0]:null;};
    main.ontouchend=e=>{
        if(!start||details) return;
        const dx=e.changedTouches[0].clientX-start.clientX,dy=e.changedTouches[0].clientY-start.clientY;
        if(Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.6) go(page+(dx<0?1:-1));
        start=null;
    };
    function render(){
        const top=s.ranked[0], [plate,why,tag]=types[s.type];
        info.textContent=details?'Return ×':mode+'  ·  About';
        prev.disabled=page===0;
        next.textContent=page===5?'↺':'→';
        next.setAttribute('aria-label',page===5?'Start over':'Next page');
        select('footer').hidden=details;
        select('nav').querySelectorAll('button').forEach((b,i)=>b.setAttribute('aria-current',String(page===i)));
        const picture=node('div','picture'), panel=node('section','copy');
        main.replaceChildren(picture,panel);
        main.className=details?'details':'p'+page;
        main.scrollTop=0;
        const illustration=details?5:[0,1,2,s.demo?3:5,plate,5][page];
        const painting=node('div','painting');
        painting.style.backgroundImage='url("'+art+'")';
        painting.style.backgroundPosition=(illustration%3)*50+'% '+(illustration>2?100:0)+'%';
        picture.append(painting);
        const add=(tag,cls,val)=>{const el=node(tag,cls,val);panel.append(el);return el;};
        const eyebrow=v=>add('div','kicker',v);
        const title=v=>add('h1','',v);
        const sub=v=>add('p','sub',v);
        const quip=v=>{panel.insertAdjacentHTML('beforeend',ornament);add('p','aside',v);};
        const fact=(a,b)=>{
            const e=add('div','fact');
            e.append(node('span','',a),node('span','',b));
        };
        if(details){
            eyebrow('Behind the numbers');
            title(s.demo?'Fictional edition':'About your year');
            sub(s.demo?'All numbers and names in this edition are examples. No chats were read.':(s.single?'Selected character only. ':'Loaded characters only. ')+num(s.files)+' one-to-one chat files read. Group and root chats are excluded.');
            sub('Through '+s.through+' · '+s.zone+'. Favorites count separate writing days. The hour and month reflect the most saved replies.');
            if(!s.demo) sub('Estimates exclude hidden turns and obvious imports. Edits and other imports may affect totals. '+s.copies+' repeated timestamps collapsed, '+s.ambiguous+' undated or unclear turns skipped, '+s.imports+' likely imports skipped, '+s.unavailable+' cards with missing or unavailable folders.');
            sub('Your Redacted Edition omits names, portraits and precise times. Nothing is posted automatically.');
            return;
        }
        if(page===0){
            eyebrow('A year in stories');
            title('Timeless').append(node('em','','Wrapped'));
            add('div','year','2026');
            const open=add('button','action','Open your year   →');
            open.onclick=()=>{go(1);layout.focus();};
        }else if(page===1){
            eyebrow('I   /   In your own words');
            title(num(s.words));
            sub('words in your saved replies');
            fact('Replies',num(s.replies));
            fact('Longest reply',num(s.longest)+' words');
            quip(s.words>=150000?'Two novels’ worth of words. And you still haven’t told them how you feel.':'A blank page never stood a chance.');
        }else if(page===2){
            eyebrow('II   /   Your favorite hour');
            title((s.hour%12||12)+':00 '+(s.hour<12?'AM':'PM'));
            sub(s.hour<5?'“One more reply,” you said.':'Your busiest hour at the Tavern.');
            const bars=add('div','months');
            s.months.forEach((v,i)=>{
                const bar=node('div',i===s.month?'peak':'');
                bar.style.setProperty('--height',Math.round(v/Math.max(...s.months)*100)+'%');
                bar.title=monthNames[i]+' · '+num(v);
                bar.append(node('span','',monthNames[i][0]));
                bars.append(bar);
            });
            fact('Busiest month',monthNames[s.month]);
            fact('Longest streak',dayText(s.streak));
        }else if(page===3){
            eyebrow(s.single?'III   /   Your chosen character':'III   /   Familiar faces');
            const name=title(top.name);
            if(top.name.length>11) name.className='smaller';
            sub('You wrote together on '+dayText(top.days)+'.');
            for(const c of s.ranked.slice(1,4)) fact(c.name,dayText(c.days));
            quip(top.days>30?'Shall we keep your usual table?':'Every story starts somewhere.');
        }else if(page===4){
            eyebrow('IV   /   Your Tavern archetype');
            title(s.type).className='type';
            sub(why);
            quip(tag);
        }else{
            eyebrow('V   /   The Redacted Edition');
            title('Your keepsake');
            sub(s.type);
            fact('Writing days',num(s.days));
            fact('Characters',num(s.cards));
            fact('Saved words',num(s.words));
            const save=add('button','action','Preview & save   ↓');
            save.onclick=()=>previewCard(layout,art,s);
            add('small','','No names, portraits or exact times.');
        }
        if(!s.demo) add('small','coverage',(s.single?'One character':'Solo chats')+' · Estimates through '+s.through);
    }
    render();
    layout.focus({preventScroll:true});
    return layout;
}

function previewCard(layout,art,s){
    const sheet=node('dialog','sheet');
    sheet.setAttribute('aria-label','Redacted Edition preview');
    const canvas=node('canvas','');
    canvas.width=1080;canvas.height=1350;
    const ctx=canvas.getContext('2d');
    const draw=(text,y,size,color='#ffeacb',family='TTFolio, Georgia, serif')=>{
        ctx.fillStyle=color;
        ctx.font=size+'px '+family;
        ctx.textAlign='center';
        ctx.fillText(text,540,y,920);
    };
    const close=node('button','back','Back'),save=node('button','action','Save PNG');
    sheet.append(canvas,close,save);
    layout.append(sheet);
    sheet.onclose=()=>sheet.remove();
    sheet.onkeydown=e=>e.stopPropagation();
    close.onclick=()=>sheet.close();
    sheet.showModal();
    const img=new Image();
    save.disabled=true;
    img.onload=async()=>{
        await document.fonts.ready;
        if(!sheet.open) return;
        ctx.fillStyle='#0f0909';ctx.fillRect(0,0,1080,1350);
        const i=types[s.type][0];
        ctx.drawImage(img,i%3*512+3,Math.floor(i/3)*512+3,506,506,210,80,660,660);
        const fade=ctx.createRadialGradient(540,410,220,540,410,330);
        fade.addColorStop(0,'#0f090900');fade.addColorStop(1,'#0f0909');
        ctx.fillStyle=fade;ctx.fillRect(0,0,1080,800);
        ctx.strokeStyle='#c69858';ctx.lineWidth=2;ctx.strokeRect(32,32,1016,1286);
        ctx.strokeRect(43,43,994,1264);
        draw('T I M E L E S S    T A V E R N     /     2 0 2 6',112,24);
        draw(s.type,815,116,'#f6ce8c');
        draw(num(s.words)+' saved words',935,67);
        draw(dayText(s.days)+'    ·    '+num(s.cards)+(s.cards===1?' character':' characters'),1018,55);
        draw('✦',1110,34,'#eac080','serif');
        draw('T H E    R E D A C T E D    E D I T I O N',1190,24);
        draw(s.demo?'FICTIONAL SAMPLE':(s.single?'ONE CHARACTER':'SOLO CHATS')+'  ·  ESTIMATES THROUGH '+s.through.toUpperCase(),1250,21,'#ccad8b','sans-serif');
        save.disabled=false;
    };
    img.onerror=()=>{save.textContent='Art unavailable';};
    img.src=art;
    save.onclick=()=>{
        const a=node('a','');
        a.download='Timeless-2026-Redacted'+(s.demo?'-Demo':'')+'.png';
        a.href=canvas.toDataURL('image/png');
        a.click();
    };
}
