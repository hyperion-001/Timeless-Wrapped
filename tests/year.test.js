import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createYear, timestamp } from '../core.js';
import { scan } from '../reader.js';
import { sample } from '../viewer.js';
const reply = (iso,mes='secret test sentence')=>({is_user:true,mes,send_date:iso});
const fixture = () => createYear({zone:'America/Chicago',now:Date.parse('2027-01-02T00:00Z')});
const first='2026-01-01T06:00:00Z';

test('local year boundary includes late Dec 31 and excludes early Jan 1 UTC',()=>{
    const y=fixture();
    y.beginCard('A')([reply('2026-01-01T05:59:59Z'),reply(first),reply('2027-01-01T05:59:59Z'),reply('2027-01-01T06:00:00Z')]);
    assert.equal(y.finish().replies,2);
    assert.equal(y.finish().days,2);
    assert.equal(y.finish().through,'Dec 31, 2026');
});
test('spring DST and consecutive civil dates',()=>{
    const y=fixture();
    y.beginCard('A')(['07','08','09','12'].map(d=>reply('2026-03-'+d+'T14:00:00Z')));
    assert.equal(y.finish().streak,3);
    assert.equal(y.finish().hour,9);
});
test('ignores greetings, swipes, hidden rows, headers, blanks, bots and malformed dates',()=>{
    const y=fixture();
    y.beginCard('A')([null,{}, {mes:'hi',swipes:['hi','hello']}, {...reply(first),is_system:true},
        {...reply(first),is_user:false},reply(first,' '),reply('invalid'),reply('2026-02-29T06:00:00Z'),reply('2026-12-01T06:00:00')]);
    assert.equal(y.finish().replies,0);
    assert.equal(y.finish().ambiguous,3);
    assert.equal(y.finish().type,'The Visitor');
});
test('distinct timestamps retain repeated prose, copied instants collapse within each card',()=>{
    const y=fixture(),add=y.beginCard('A');
    add([reply(first),reply(timestamp(first)+1)]);
    add([reply(first),reply('2026-02-03T06:00:00Z')]);
    y.beginCard('B')([reply(first)]);
    const result=y.finish();
    assert.deepEqual(result.ranked,[{name:'A',days:2,replies:3},{name:'B',days:1,replies:1}]);
    assert.equal(result.replies,4);
    assert.equal(result.words,12);
    assert.equal(result.copies,1);
    assert.ok(!JSON.stringify(result).includes('secret'));
});
test('future messages excluded and unicode words counted',()=>{
    const y=createYear({zone:'UTC',now:Date.parse(first)});
    y.beginCard('A')([reply(first,"L’été était là"),reply(timestamp(first)+1)]);
    assert.equal(y.finish().longest,3);
    assert.equal(y.finish().replies,1);
});
test('hour, month, nightingale and demo arithmetic',()=>{
    const y=fixture();
    y.beginCard('A')(Array.from({length:21},(_,i)=>reply(timestamp(first)+i*86400000)));
    assert.equal(y.finish().type,'The Nightingale');
    assert.equal(y.finish().month,0);
    assert.equal(y.finish().hour,0);
    assert.equal(sample.months.reduce((a,b)=>a+b),sample.replies);
});
const ctx={characters:[{avatar:'a.png',name:'A'},{avatar:'b.png',name:'B'}],characterId:1,getRequestHeaders:()=>({'X-CSRF-Token':'example'})};
const listing=[{file_id:'one',file_name:'one.jsonl'},{file_id:'two imported',file_name:'two imported.jsonl'}];
const noop=()=>{};
function server(log,{change=false,files=listing}={}) {
    let sessionCalls=0;
    return async (path,opts)=>{
        assert.equal(opts.credentials,'same-origin');
        assert.equal(opts.mode,'same-origin');
        assert.equal(opts.redirect,'error');
        assert.equal(opts.cache,'no-store');
        assert.equal(opts.headers['X-CSRF-Token'],'example');
        const data=opts.body?JSON.parse(opts.body):null;
        log.push([path,data]);
        if (path==='/api/users/me') return Response.json({handle:change && sessionCalls++?'different':'owner'});
        if (path==='/api/characters/chats') return Response.json(files);
        if (path==='/api/chats/get') return Response.json([{chat_metadata:{}},reply(first)]);
        throw Error('unexpected request');
    };
}
test('single selection uses only listed files and no account or path parameter',async()=>{
    const log=[];
    const r=await scan(ctx,true,new AbortController().signal,noop,server(log));
    assert.deepEqual(log,[['/api/users/me',null],['/api/characters/chats',{avatar_url:'b.png',simple:true}],
        ['/api/chats/get',{avatar_url:'b.png',file_name:'one'}],['/api/users/me',null]]);
    assert.equal(r.files,1);
    assert.equal(r.imports,1);
    assert.doesNotMatch(JSON.stringify(r),/secret|owner|\.jsonl/);
});
test('all-cards mode reads each avatar once',async()=>{
    const result=await scan({...ctx,characters:[...ctx.characters,ctx.characters[0]]},false,new AbortController().signal,noop,server([]));
    assert.equal(result.files,2);
});
test('session switch discards results',async()=>{
    await assert.rejects(scan(ctx,true,new AbortController().signal,noop,server([],{change:true})),/Account changed/);
});
test('untrusted file path is rejected before chat access',async()=>{
    const log=[];
    await assert.rejects(scan(ctx,false,new AbortController().signal,noop,server(log,{files:[{file_id:'../a',file_name:'../a.jsonl'}]})));
    assert.equal(log.length,2);
});
test('cancel stops further requests',async()=>{
    const log=[],c=new AbortController();
    await assert.rejects(scan(ctx,false,c.signal,()=>c.abort(),server(log)),{name:'AbortError'});
    assert.equal(log.length,1);
});
test('HTML sign-in page or permission error fails closed',async()=>{
    for (const res of [new Response('<html>'),Response.json({},{status:403})]){
        await assert.rejects(scan(ctx,true,new AbortController().signal,noop,async()=>res),/Read failed/);
    }
});

test('deployment manifest and presentation files are present',async()=>{
    const {readFileSync}=await import('node:fs');
    const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
    const manifest=JSON.parse(read('manifest.json'));
    assert.equal(manifest.version,JSON.parse(read('package.json')).version);
    assert.match(read(manifest.js),/getContext/);
    assert.match(read(manifest.css),/@font-face/);
    assert.match(read('story.css'),/\.gate\s*\{/);
    assert.doesNotMatch(read('story.css'),/export function/);
    assert.equal(sample.ranked[0].days<=sample.days,true);
});
