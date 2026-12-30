// Project thin polished vanes into a square viewport. Artwork is generated
// locally from geometry. No bitmaps, libraries or external render services.
const tau=2*Math.PI, {sin,cos}=Math;
function metal(c,x,y,u,v,intensity=1,blue=false) {
    const g=c.createLinearGradient(x,y,u,v);
    const steel=blue?['#0a121d','#6396ec','#c5e3ff','#294e8f','#0e1525','#75a9fa','#253c66']:['#171b22','#8c9cad','#ffffff','#788392','#151d29','#cfdef1','#364350'];
    for(const [i,p] of [0,.18,.25,.36,.58,.83,1].entries()) g.addColorStop(p,steel[i]);
    c.globalAlpha=intensity;
    c.strokeStyle=g;
    return g;
}
function sculpture(c,t,k) {
    const rings=[];
    const count=k===5?117:170;
    const tilt=k===5?1.08:.65+.12*sin(t*.38);
    const azimuth=k===5?.36:-.7+.12*cos(t*.32);
    for(let i=0;i<count;i++){
        const u=tau*i/count, points=[];
        const a=(k===5?1.5:1)*u+.18*t+.45;
        const r=k===5?225:267+12*cos(3*u+.2*t);
        const height=(k===5?94:60)*sin(2*u+.15*t);
        let depth=0;
        for(let j=0;j<=48;j++){
            const v=tau*j/48;
            const wide=(k===5?140:135)*cos(v), thin=(k===5?50:58)*sin(v);
            const radius=r+wide*cos(a)-thin*sin(a);
            const x=radius*cos(u), by=radius*sin(u), bz=height+wide*sin(a)+thin*cos(a);
            const y=by*cos(tilt)-bz*sin(tilt), z=bz*cos(tilt)+by*sin(tilt);
            const p=1/(1-z/2600);
            points.push([(x*cos(azimuth)-y*sin(azimuth))*p,(x*sin(azimuth)+y*cos(azimuth))*p]);
            depth+=z;
        }
        rings.push({points,z:depth/points.length,u});
    }
    rings.sort((a,b)=>a.z-b.z);
    for(const {points,z,u} of rings){
        c.beginPath();
        for(const [x,y] of points)c.lineTo(x,y);
        c.closePath();
        c.globalAlpha=1;
        c.fillStyle='#060910';c.fill();
        const lum=.81+.11*sin(3*u+.24*t)+.07*cos(u-t*.45);
        metal(c,...points[0],...points[24],lum,cos(u-.09*t)>.82);
        c.lineWidth=k===5?3.8:3.6;
        c.stroke();
    }
}
function wave(c,t){
    for(let j=0;j<80;j++){
        const f=j/79;
        c.beginPath();
        for(let i=0;i<=180;i++){
            const u=i/180,x=920*(u-.5),y=sin(u*Math.PI)**.66*
                (190*sin(u*7+f*4+t*.44)+90*cos(u*10-f*4.6+t*.26)+130*(f-.5));
            c.lineTo(x,y);
        }
        metal(c,-400,-150,390,180,.55+.28*cos(f*4+t*.3),f<.46);
        c.lineWidth=2.35;c.stroke();
    }
}
function dial(c,t,h){
    for(let i=0;i<240;i++){
        const major=i%20===0;
        c.rotate(tau/240);
        c.beginPath();c.moveTo(0,-392);c.lineTo(0,major?-320:-368);
        c.strokeStyle=major?'#e4edff':'#647287';c.lineWidth=major?4:1.5;c.stroke();
    }
    c.beginPath();c.arc(0,0,304,0,tau);
    c.fillStyle='#05070b';c.shadowBlur=46;c.shadowColor='#417bda';c.fill();c.shadowBlur=0;
    metal(c,-290,-200,270,330);c.lineWidth=5;c.stroke();
    for(const [angle,len,width,color] of [[h*tau/12,213,10,'#a4caff'],[0,286,4,'white'],[t*.1047+2.2,330,2,'#6399fb']]){
        c.save();c.rotate(angle);c.strokeStyle=color;c.lineWidth=width;
        c.beginPath();c.moveTo(0,35);c.lineTo(0,-len);c.stroke();c.restore();
    }
    c.fillStyle='#deebff';c.beginPath();c.arc(0,0,13,0,tau);c.fill();
}
export function drawFigure(c,k,t,h=0){
    c.save();c.translate(500,500);
    if(k===1)wave(c,t);
    else if(k===2)dial(c,t,h);
    else sculpture(c,t,k);
    c.restore();
}
export function animateFigure(container,k,still,h){
    const canvas=document.createElement('canvas');
    canvas.className='form';
    canvas.width=canvas.height=Math.min(1100,Math.max(540,Math.round(innerWidth*devicePixelRatio*.85)));
    canvas.setAttribute('aria-hidden','true');
    container.append(canvas);
    const c=canvas.getContext('2d');
    c.scale(canvas.width/1000,canvas.height/1000);
    const start=performance.now();
    let prev=-100;
    function frame(t){
        if(!canvas.isConnected)return;
        if(t-prev>=1000/26){
            c.clearRect(0,0,1000,1000);
            drawFigure(c,k,(t-start)/1000,h);
            prev=t;
        }
        if(!still)requestAnimationFrame(frame);
    }
    frame(start);
}
