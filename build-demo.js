// Offline demo deliberately excludes reader.js and the SillyTavern integration.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');
const data=(f,t)=>'data:'+t+';base64,'+readFileSync(f).toString('base64');
const fonts=read('fonts.css').replace(/\.\/assets\/[\w]+\.woff/g,file=>data(file,'font/woff'));
const html=`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'none'">
<title>Timeless Wrapped · Fictional edition</title>
<!-- ${read('assets/OFL.txt')} -->
<style>html,body{margin:0;height:100dvh;background:#0b0809}${fonts}\n${read('story.css')}</style>
<body><script>${read('viewer.js').replace(/^export /gm,'')}
showStory(document.body,sample,null,'${data('assets/plates.webp','image/webp')}');
</script></body></html>`;
mkdirSync('dist',{recursive:true});
writeFileSync('dist/Timeless-Wrapped.html',html);
