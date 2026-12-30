import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const data=(f,t)=>'data:'+t+';base64,'+readFileSync(f).toString('base64');
const fonts=read('fonts.css').replace(/\.\/assets\/[\w]+\.woff/g,file=>data(file,'font/woff'));
const art=Object.fromEntries(['faces'].map(k=>[k,data('assets/'+k+'.webp','image/webp')]));
const html=`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: blob:; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'">
<title>Timeless Wrapped · Between Us demo</title>
<!-- ${read('assets/OFL.txt')} -->
<style>html,body{margin:0;height:100dvh;background:#060810}${fonts}\n${read('story.css')}</style>
<body><script>${['motion.js','affinity.js','keepsake.js','viewer.js'].map(f=>read(f).replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n')}
showStory(document.body,sample,null,${JSON.stringify(art)});
</script></body></html>`;
mkdirSync('dist',{recursive:true});
writeFileSync('dist/Between-Us.html',html);
