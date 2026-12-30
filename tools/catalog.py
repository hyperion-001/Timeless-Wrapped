"""Read only a nominated master character directory and associated books.
Python 3.10+. No network, generated code, account enumeration or file writes.
"""
import argparse, base64, collections, json, os, re, stat, struct, sys, unicodedata
from pathlib import Path

# Shared, small discovery vocabulary. Proposals are never auto-approved.
TRAITS = {
 'Tsundere': r'tsundere|prickly.{0,70}(?:caring|soft|tender)|hides? (?:his|her|their) affection behind',
 'Yandere': r'yandere|obsessively possessive',
 'Kuudere': r'kuudere|emotionless exterior.{0,70}warm',
 'Dandere': r'dandere|shy and withdrawn',
 'Flirt': r'flirt(?:y|atious|s|ing)?|incorrigible flirt',
 'Tease': r'playful(?:ly)? teas(?:e|ing)|teasing banter',
 'Protective': r'protective|fiercely protects',
 'Possessive': r'possessive|territorial',
 'Stoic': r'stoic|emotionally reserved',
 'Soft-hearted': r'soft.hearted|tender.hearted|gentle soul',
 'Mischievous': r'mischievous|prankster|trickster',
 'Sarcastic': r'sarcastic|sardonic|dry wit',
 'Rival': r'rivals?|nemesis',
 'Villain': r'villain|antagonist',
 'Antihero': r'anti.?hero|morally gr[ae]y',
 'Shy': r'shy|bashful|timid',
 'Charismatic': r'charismatic|silver.tongued',
 'Brooding': r'brooding|broods',
}
TAGS = {
 'AnyPOV':r'any[ -]?pov','FemPOV':r'fem(?:ale)?[ -]?pov','MalePOV':r'male[ -]?pov',
 'OC':r'oc|original character','Multiple Characters':r'multiple characters|ensemble cast|multi.char',
 'RPG':r'rpg|role.playing game','Angst':r'angst','Fluff':r'fluff','Romance':r'romance|romantic',
 'Slow Burn':r'slow[ -]?burn','Enemies to Lovers':r'enemies.to.lovers',
 'Friends to Lovers':r'friends.to.lovers','Found Family':r'found family','Forbidden Love':r'forbidden love',
 'Fantasy':r'fantasy|sorcery','Sci-Fi':r'sci.fi|science fiction','Cyberpunk':r'cyberpunk',
 'Historical':r'historical|18th century|medieval','Modern':r'modern.day|contemporary|modern setting',
 'Horror':r'horror','Gothic':r'gothic','Supernatural':r'supernatural|paranormal',
 'Vampire':r'vampire','Fae':r'fae|faerie','Demi-human':r'demi.?human',
 'Slice of Life':r'slice.of.life','Adventure':r'adventure','Mystery':r'mystery',
}
MIB=1024*1024
def norm(s):
    return ''.join(c for c in unicodedata.normalize('NFKC',s).casefold() if c.isalnum())

def clean(s,limit):
    if not isinstance(s,str): return ''
    s=s[:limit*5]
    s=re.sub(r'<(script|style)\b[^>]*>.*?</\1\s*>',' ',s,flags=re.I|re.S)
    s=re.sub(r'<[^>]{0,1500}>|https?://\S+|data:\S+', ' ',s)
    return ' '.join(s.split())[:limit]

def safe_file(p,root,limit):
    # Direct children only. Only explicitly authorized roots may contain a target.
    if p.parent!=root or p.is_symlink(): raise ValueError()
    st=p.lstat()
    if not stat.S_ISREG(st.st_mode) or st.st_nlink!=1 or st.st_size>limit: raise ValueError()
    f=os.fdopen(os.open(p,os.O_RDONLY|os.O_NOFOLLOW|os.O_NONBLOCK),'rb')
    if not os.path.samestat(os.fstat(f.fileno()),st):
        f.close()
        raise ValueError()
    return f

def card_data(path,root):
    with safe_file(path,root,64*MIB) as f:
        if path.suffix.lower()=='.json':
            raw=f.read(4*MIB+1)
            if len(raw)>4*MIB: raise ValueError()
            return json.loads(raw)
        if f.read(8)!=b'\x89PNG\r\n\x1a\n': raise ValueError()
        fields={}
        for _ in range(4096):
            head=f.read(8)
            if len(head)!=8: break
            size,key=struct.unpack('>I4s',head)
            if key==b'IEND': break
            if key==b'tEXt' and size<=6*MIB:
                name,_,payload=f.read(size).partition(b'\0')
                if name in (b'chara',b'ccv3'):
                    try: fields[name]=json.loads(base64.b64decode(payload,validate=True))
                    except Exception: pass
            else: f.seek(size,1)
            f.seek(4,1)
        return fields.get(b'ccv3') or fields[b'chara']

def lore_sample(doc,label):
    entries=doc.get('entries',[])
    entries=list(entries.values()) if isinstance(entries,dict) else entries
    if not isinstance(entries,list): return ''
    def score(e):
        keys=e.get('key',e.get('keys',[]))
        fields=[clean(e.get('comment'),100),clean(e.get('name'),100)]
        if isinstance(keys,list): fields.extend(clean(k,60) for k in keys[:8])
        heading=' '.join(fields)
        if norm(label) and norm(label) in norm(heading): return 3
        return 2 if re.search(r'persona|personality|overview|setting|world|relationship|character',heading,re.I) else int(bool(e.get('constant')))
    ranked=sorted((e for e in entries[:1500] if isinstance(e,dict) and not e.get('disable') and e.get('enabled') is not False),key=score,reverse=True)
    return ' '.join(clean(e.get('content'),300) for e in ranked[:4])[:1200]

def creator_parts(filename):
    m=re.fullmatch(r'Z-([^-]+)-(.+)',filename,re.I)
    return m.groups() if m else ('','')

def propose(path,root,worlds,shared,books,by_name,world_names):
    raw=card_data(path,root)
    data=raw.get('data') or raw
    label=clean(data.get('name'),100) or path.stem
    tags=data.get('tags') or []
    notes=data.get('creator_notes') or data.get('creatorcomment') or raw.get('creatorcomment')
    alt=data.get('alternate_greetings') or []
    src={'tags':clean(' '.join(x for x in tags[:40] if isinstance(x,str)),360) if isinstance(tags,list) else '',
         'notes':clean(notes,700),'description':clean(data.get('description'),900),
         'personality':clean(data.get('personality'),480),'scenario':clean(data.get('scenario'),400),
         'opening':clean(data.get('first_mes'),500),
         'alternates':' '.join(clean(g,200) for g in alt[:3]) if isinstance(alt,list) else ''}
    issues=['verify-avatar'] if path.suffix!='.png' else []
    embedded=data.get('character_book') or {}
    if not isinstance(embedded,dict): embedded={}
    src['embedded']=lore_sample(embedded,label)
    refs=[]
    ext=data.get('extensions') or {}
    for val in [ext.get('world') if isinstance(ext,dict) else None,embedded.get('name')]:
        if isinstance(val,str) and val.strip():
            ref=re.sub(r'\.json$','',val.strip(),flags=re.I)
            if len(ref)>180 or '/' in ref or '\\' in ref or ref in ('.','..'):
                issues.append('invalid-link')
            elif ref not in refs: refs.append(ref)
    targets={norm(label),norm(path.stem)}-{''}
    matches=sorted({k for key in targets for k in by_name.get(key,[])})
    explicit=[r for r in refs if r in books]
    if not explicit and not refs and 'invalid-link' not in issues:
        if len(matches)==1:
            explicit=matches
            issues.append('inferred-link')
        elif len(matches)>1: issues.append('ambiguous-link')
    if refs and len(explicit)<len(refs): issues.append('unresolved-link')
    if not explicit and not src['embedded']: issues.append('no-readable-link')
    creators=set()
    verified=[]
    for ref in explicit[:2]:
        book=books[ref]
        try:
            target=book.resolve(strict=True)
            if target.parent not in (worlds,shared) or target.suffix.lower()!='.json': raise ValueError()
            if book.is_symlink() and target.name != book.name: raise ValueError()
            with safe_file(target,target.parent,16*MIB) as f:
                contents=json.loads(f.read(16*MIB+1))
            src['linked'+str(len(verified)+1)]=lore_sample(contents,label)
            verified.append(ref)
            author,_=creator_parts(ref)
            if author: creators.add(author)
        except Exception: issues.append('book-skipped')
    explicit=verified
    creator=next(iter(creators)) if len(creators)==1 else None
    if len(creators)>1: issues.append('creator-conflict')
    if not creator: issues.append('creator-unconfirmed')
    if creator and data.get('creator') and norm(creator)!=norm(str(data['creator'])): issues.append('creator-mismatch')
    if any(re.search(r'\(\d+\)$',x) for x in explicit): issues.append('versioned-book')
    signals={}
    def vote(dictionary,limit):
        found=[]
        for tag,pattern in dictionary.items():
            hit=[field for field,s in src.items() if s and re.search(r'(?<!\w)(?:'+pattern+r')(?!\w)',s,re.I)]
            if not hit:continue
            points=sum(4 if x=='tags' else 2 if x in ['notes','description','personality'] else 1 for x in hit)
            found.append((points,tag,hit))
        chosen=sorted(found,key=lambda v:(-v[0],v[1]))[:limit]
        for _,tag,hit in chosen: signals[tag]=hit
        return [tag for _,tag,_ in chosen]
    traits=vote(TRAITS,4)
    tags=vote(TAGS,7)
    if not traits: issues.append('trait-review')
    if len([t for t in tags if t.endswith('POV')])>1: issues.append('pov-conflict')
    candidates=[]
    for name in dict.fromkeys(world_names):
        if norm(name) in [norm(creator_parts(ref)[1] or ref) for ref in explicit] or any(
            re.search(r'(?<!\w)'+re.escape(name)+r'(?!\w)',v,re.I) for v in src.values()):
            candidates.append(name)
    if len(candidates)>1: issues.append('world-conflict')
    world=candidates[0] if len(candidates)==1 else None
    return dict(avatar=path.stem+'.png',status='pending',creator=creator,world=world,traits=traits,tags=tags,
                evidence=signals,flags=issues),explicit

def audit(chars,worlds,shared=None,names=()):
    if Path(chars).is_symlink() or Path(worlds).is_symlink(): raise ValueError()
    chars=Path(chars).resolve(strict=True)
    worlds=Path(worlds).resolve(strict=True)
    shared=Path(shared).resolve(strict=True) if shared else None
    if chars.name!='characters' or worlds.name!='worlds' or chars.parent!=worlds.parent: raise ValueError()
    books={p.stem:p for p in worlds.iterdir() if p.suffix.lower()=='.json'}
    by_name=collections.defaultdict(list)
    for key in books:
        suffix=norm(creator_parts(key)[1])
        if suffix: by_name[suffix].append(key)
    inputs=sorted((p for p in chars.iterdir() if p.suffix.lower() in ('.png','.json')),key=lambda p:p.name)
    rows=[]; links=collections.defaultdict(list)
    for p in inputs:
        try:
            row,refs=propose(p,chars,worlds,shared,books,by_name,names)
            for ref in refs:links[ref].append(row)
        except Exception:
            row=dict(avatar=p.stem+'.png',status='pending',creator=None,world=None,traits=[],tags=[],flags=['card-skipped'])
        rows.append(row)
    for i,group in enumerate((g for g in links.values() if len(g)>1),1):
        for row in group:row.setdefault('sharedBookGroups',[]).append(i)
    counts=collections.Counter(r['avatar'].casefold() for r in rows)
    for row in rows:
        if counts[row['avatar'].casefold()]>1:row['flags'].append('duplicate-avatar')
    return dict(schema=1,cards=rows)

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('characters')
    parser.add_argument('worlds')
    parser.add_argument('--shared',help='Exact approved directory of canonical shared world files')
    parser.add_argument('--world',action='append',default=['Ravenwood','Lindenfold'])
    parser.add_argument('--summary',action='store_true',help='Print counts only, without identifying fields')
    args=parser.parse_args()
    try:
        report=audit(args.characters,args.worlds,args.shared,args.world)
        if args.summary:
            rows=report['cards']
            report=dict(cards=len(rows),withTraits=sum(bool(x['traits']) for x in rows),
                        withCreators=sum(bool(x['creator']) for x in rows),
                        withWorlds=sum(bool(x['world']) for x in rows),
                        sharedGroups=len({n for x in rows for n in x.get('sharedBookGroups',[])}),
                        flags=collections.Counter(f for x in rows for f in x['flags']))
        print(json.dumps(report,ensure_ascii=True,separators=(',',':')))
    except Exception:
        sys.exit('Catalog check failed. Verify the two exact master directories.')
