import { animateFigure } from './motion.js';
import { showStory, sample } from './viewer.js';
import { affinity } from './affinity.js';
import { scan } from './reader.js';

const asset = file => new URL(file, import.meta.url).href;
let active;
function openWrapped() {
    if (active) return;
    const modal = document.createElement('dialog');
    active = modal;
    modal.setAttribute('aria-label','Timeless Wrapped 2026');
    modal.style.cssText = 'margin:0!important;padding:0!important;max-width:none!important;max-height:none!important;inset:0!important;width:100vw!important;height:100dvh!important;background:#06080f!important;border:0!important;border-radius:0!important;color:#ecf0ff;';
    const host=document.createElement('div');
    host.style.cssText='height:100%;width:100%;';
    const shadow=host.attachShadow({mode:'closed'});
    const link=document.createElement('link');
    link.rel='stylesheet';
    link.href=asset('story.css');
    const mount=document.createElement('div');
    mount.style.height='100%';
    shadow.append(link,mount);
    modal.append(host);
    const controller=new AbortController();
    const close=()=>modal.close();
    modal.onclose=()=>{
        controller.abort();
        mount.replaceChildren();
        modal.remove();
        active=null;
        window.removeEventListener('pagehide',close);
    };
    window.addEventListener('pagehide',close);
    document.body.append(modal);
    modal.showModal();
    function view(stats){
        if(!modal.open) return;
        mount.replaceChildren();
        showStory(mount,stats,close,{
            faces:asset('assets/faces.webp')},controller.signal);
    }
    modal.addEventListener('keydown',e=>e.stopPropagation());
    const gate=document.createElement('section');
    gate.className='gate';
    mount.append(gate);
    const add=(tag,cls,text,handler)=>{
        const e=document.createElement(tag);
        e.className=cls;
        e.textContent=text;
        if(handler) e.onclick=handler;
        gate.append(e);
        return e;
    };
    const exit=()=>add('button','back','Close',close);
    async function start(single){
        gate.replaceChildren();
        add('h1','','Reading your year');
        const status=add('p','','Checking your session…');
        status.setAttribute('role','status');
        add('button','action','Cancel',close).focus();
        try {
            const result=await scan(globalThis.SillyTavern.getContext(),single,controller.signal,
                (card,total,n)=>{status.textContent='Character '+card+' of '+total+' · '+n+' files read';});
            if(result.replies) {
                if(!single && result.ranked.length>=3) {
                    try {
                        const catalog=await fetch(asset('registry.json'),{mode:'same-origin',redirect:'error',signal:controller.signal});
                        if(catalog.ok) result.taste=affinity(result.ranked,await catalog.json());
                    } catch { /* Missing registry never blocks a recap. */ }
                }
                return view(result);
            }
            gate.replaceChildren();
            add('h1','','No dated replies');
            add('p','','No eligible 2026 replies found across '+result.files+' files. '+result.unavailable+' card folders unavailable. '+result.ambiguous+' unclear dates. Try a different character or check the device date.');
        } catch {
            if(controller.signal.aborted) return;
            gate.replaceChildren();
            add('h1','','Reading stopped');
            add('p','','No results retained. Check the session, available chats and pilot size limits. Try a single character first.');
        }
        exit().focus();
    }
    const figure=add('div','gateFigure','');
    animateFigure(figure,0,matchMedia('(prefers-reduced-motion: reduce)').matches);
    add('div','tag','Timeless Tavern   /   2026');
    add('h1','','Timeless Wrapped');
    add('p','','I remember who kept you up. Do you?');


    const context=globalThis.SillyTavern.getContext();
    add('button','action','Scan all my characters',()=>start(false));
    if(!context.groupId && context.characters?.[context.characterId]?.avatar)
        add('button','action alt','Scan current character',()=>start(true));
    add('button','back','View fictional demo',()=>view(sample));
    exit();
    add('small','','Reads solo chats in this browser. Nothing posts automatically.');
}
function install() {
    const parent=document.getElementById('extensions_settings');
    if(!parent || document.getElementById('tt-wrapped-launch')) return;
    const button=document.createElement('button');
    button.type='button';
    button.className='menu_button menu_button_icon interactable';
    button.id='tt-wrapped-launch';
    button.style.width='100%';
    button.textContent='Timeless Wrapped · 2026';
    button.onclick=openWrapped;
    parent.append(button);
}
if(document.readyState==='loading') document.addEventListener('DOMContentLoaded',install,{once:true});
else install();
