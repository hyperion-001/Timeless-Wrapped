import {test} from 'node:test';
import assert from 'node:assert/strict';
import {affinity,portraitPath} from '../affinity.js';

const ranked=['a','b','c','d','e'].map(x=>({avatar:x+'.png'}));
const cards=ranked.map(({avatar},i)=>({avatar,status:'approved',creator:'Hype',
    traits:i%2?['Stoic']:['Tease','Tease'],world:i<3?'Lindenfold':null}));
const find=rows=>affinity(ranked,{schema:1,cards:rows});

test('one vote per character, independent world, creator and trait winners',()=>{
    const a=find(cards);
    assert.equal(a.creator.count,5);
    assert.equal(a.world.count,3);
    assert.deepEqual(a.trait,{tag:'Tease',count:3,avatars:['a.png','c.png','e.png']});
});
test('ties, unapproved records, duplicates, low coverage and absent catalogs',()=>{
    assert.equal(find(cards.slice(0,4)).trait,null);
    assert.equal(find([...cards.slice(0,3),cards[0]]),null);
    assert.equal(find(cards.map(c=>({...c,status:'pending'}))),null);
    assert.equal(find(cards.slice(0,2)),null);
    assert.equal(affinity(ranked,{}),null);
    assert.equal(find(cards.slice(0,3)).matched,3);
    assert.equal(find(cards.map((c,i)=>({...c,traits:[String(i)],creator:null,world:null}))),null);
});
test('only literal avatar filenames become same-origin thumbnails',()=>{
    for(const name of ['../evil.png','https://test/x.png','a.svg','x\\y.png',null])
        assert.equal(portraitPath(name),null);
    assert.equal(portraitPath('Name & Co.png'),'/thumbnail?type=avatar&file=Name%20%26%20Co.png');
});
