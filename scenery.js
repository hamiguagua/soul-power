/* A hand-built pixel harbour surrounding the screen, rendered once per viewport. */
(() => {
const shapes={
 book:'M0 2h6v1h1v1h2V3h1V2h6v12h-6v1H6v-1H0zm2 2v8h4v1h1V5H6V4zm12 0h-4v1H9v8h1v-1h4z',
 heart:'M2 2h5v1h2V2h5v1h1v1h1v5h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1H6v-1H5v-1H4v-1H3v-1H2v-1H1V9H0V4h1V3h1zm1 2v1H2v3h1v1h1v1h1v1h1v1h1v1h2v-1h1v-1h1v-1h1V9h1V8h1V5h-1V4h-3v1H9v1H7V5H6V4z',
 loved:'M2 2h5v1h2V2h5v1h1v1h1v5h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1H6v-1H5v-1H4v-1H3v-1H2v-1H1V9H0V4h1V3h1z',
 prev:'M1 2h2v12H1zm3 5h2V6h2V5h2V4h2V3h2V2h1v12h-1v-1h-2v-1h-2v-1H8v-1H6V9H4z',
 next:'M13 2h2v12h-2zM1 2h1v1h2v1h2v1h2v1h2v1h2v2h-2v1H8v1H6v1H4v1H2v1H1z',
 play:'M3 1h2v1h2v1h1v1h2v1h1v1h2v1h1v2h-1v1h-2v1h-1v1H8v1H7v1H5v1H3z',
 pause:'M3 2h4v12H3zm6 0h4v12H9z',
 sound:'M1 6h3V5h1V4h1V3h1V2h2v12H7v-1H6v-1H5v-1H4v-1H1zm9-1h1v1h1v4h-1v1h-1zm2-3h1v1h1v1h1v2h1v4h-1v2h-1v1h-1v1h-1v-2h1v-2h1V6h-1V4h-1z',
 low:'M1 6h3V5h1V4h1V3h1V2h2v12H7v-1H6v-1H5v-1H4v-1H1zm9-1h1v1h1v4h-1v1h-1z',
 mute:'M0 6h3V5h1V4h1V3h1V2h2v12H6v-1H5v-1H4v-1H3v-1H0zm10-1h2v1h1v1h1V6h1V5h1v2h-1v2h1v2h-1v-1h-1V9h-1v1h-1v1h-2V9h1V7h-1z',
 cc:'M0 2h16v12H0zM1.5 4v8h13V4zm2 1h4v2H5v2h2.5v2h-4v-1h-1V6h1zm6 0h4v2H11v2h2.5v2h-4v-1h-1V6h1z',
 full:'M1 1h6v2H3v4H1zm8 0h6v6h-2V3H9zm4 8h2v6H9v-2h4zM1 9h2v4h4v2H1z',
 exit:'M5 1h2v6H1V5h4zm4 0h2v4h4v2H9zm0 8h6v2h-4v4H9zM1 9h6v6H5v-4H1z',
 repeat:'M10 1h1v1h1v1h1v1h1v1h-1v1h-1v1h-1v1h-1V6H4v1H3v2H1V6h1V5h1V4h7zM6 8H5v1H4v1H3v1H2v1h1v1h1v1h1v1h1v-3h7v-1h1v-1h1V7h-2v2h-1v1H6z',
 one:'M3 2h8V0h1v1h1v1h1v1h1v1h-1v1h-1v1h-1v1h-1V4H3v1H2v3H0V4h1V3h2zm10 12H5v2H4v-1H3v-1H2v-1H1v-1h1v-1h1v-1h1V9h1v3h8v-1h1V8h2v4h-1v1h-2zM7 5h2v6H7V7H6V6h1z',
 shuffle:'M1 3h3v1h1v1h1v1h1v2H5V7H4V6H3V5H1zm0 8h3v-1h1V9h1V8h1V7h1V6h1V5h1V4h1V3h2V1h1v1h1v1h1v2h-1v1h-1v1h-1V5h-1v1h-1v1h-1v1H9v1H8v1H7v1H6v1H5v1H1zm8-2h2v1h1v1h1V9h1v1h1v1h1v2h-1v1h-1v1h-1v-2h-2v-1h-1v-1H9z',
 search:'M4 1h6v1h2v2h1v6h-1v1h1v1h1v1h1v1h1v2h-2v-1h-1v-1h-1v-1h-1v-1h-1v1H4v-1H2v-2H1V4h1V2h2zm1 2v1H4v1H3v4h1v1h1v1h4v-1h1V9h1V5h-1V4H9V3z',
 list:'M1 2h2v2H1zm4 0h10v2H5zM1 7h2v2H1zm4 0h10v2H5zm-4 5h2v2H1zm4 0h10v2H5z',
 note:'M6 1h9v11h-1v1h-3v-1h-1v-2h1V9h2V4H7v9H6v1H3v-1H2v-2h1v-1h2V2h1z',
 close:'M2 1h2v2h2v2h2v1h1V5h2V3h2V1h2v3h-2v2h-2v2h-1v1h1v1h2v2h2v2h-3v-2h-2v-2H8v1H7v1H5v2H2v-2h2v-2h2V9h1V8H6V6H4V4H2z',
 share:'M6 5h3V1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h-1v1h-1v1h-1v1h-1v1h-1v1h-1v1H9v-4H6v1H4v1H3v1H2v1H1v-4h1V8h1V7h1V6h2z',
 info:'M4 1h8v1h2v2h1v8h-1v2h-2v1H4v-1H2v-2H1V4h1V2h2zm0 2v1H3v8h1v1h8v-1h1V4h-1V3zm3 1h2v2H7zm0 3h2v5H7z',
 copy:'M1 1h10v3H9V3H3v7h1v2H1zm4 4h10v10H5zm2 2v6h6V7z',
 sparkle:'M7 0h2v4h1v1h1v1h2v1h3v2h-3v1h-2v1h-1v1H9v4H7v-4H6v-1H5v-1H3V9H0V7h3V6h2V5h1V4h1z',
 star:'M7 0h2v4h2v1h5v2h-2v1h-1v1h-1v2h1v2h1v2h-3v-1H9v-1H7v1H5v1H2v-2h1v-2h1V9H3V8H2V7H0V5h5V4h2z',
 link:'M9 1h4v1h1v1h1v4h-1v1h-1v1h-1v1h-2V8h1V7h1V6h1V4h-1V3h-2v1H9v1H8v1H6V4h1V3h1V2h1zM1 9h1V8h1V7h1V6h2v2H5v1H4v1H3v2h1v1h2v-1h1v-1h1v-1h2v2H9v1H8v1H7v1H3v-1H2v-1H1zm5 1V8h1V7h1V6h2v2H9v1H8v1z',
 tape:'M1 2h14v1h1v10h-1v1H1v-1H0V3h1zm1 2v6h12V4zm2 2h2v2H4zm6 0h2v2h-2z'
};
const play='<path fill="#10132c" d="M4 2h9v2h4v2h3v2h3v2h3v2h3v3h2v6h-2v3h-3v2h-3v2h-3v2h-3v2h-4v2H4v-2H2V4h2z"/><path fill="#db7044" d="M6 5h5v2h4v2h3v2h3v2h3v2h3v5h-3v2h-3v2h-3v2h-3v2h-4v2H6z"/><path fill="#ffcc66" d="M6 5h5v2h4v2h3v2h3v2h3v2h3v3h-3v2h-3v2h-3v2h-3v2h-4v2H6z"/><path fill="#fff1b9" d="M6 5h5v2h4v2h-5v-2H8v17H6z"/>';
window.pixelIcon=(node,k)=>{
  if(!node)return;
  node.dataset.i=k;
  node.setAttribute('aria-hidden','true');
  node.innerHTML=k==='playBig'?'<svg viewBox="0 0 34 36">'+play+'</svg>':'<svg viewBox="0 0 16 16"><path fill="currentColor" fill-rule="evenodd" d="'+shapes[k]+'"/></svg>';
};
document.querySelectorAll('[data-i]').forEach(el=>pixelIcon(el,el.dataset.i));
const sky=document.querySelector('#sky');
const ctx=sky.getContext('2d',{alpha:false});
let last=0;
function draw(){
 const factor=innerWidth<600?2:3;
 const w=sky.width=Math.floor(innerWidth/factor),h=sky.height=Math.ceil(innerHeight/factor);
 if(!w||!h)return;
 let seed=20031030;
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const pick=n=>Math.floor(rand()*n);
 const rect=(x,y,ww,hh,color)=>{ctx.fillStyle=color;ctx.fillRect(Math.round(x),Math.round(y),Math.round(ww),Math.round(hh))};
 const horizon=Math.floor(h*.79);
 let gradient=ctx.createLinearGradient(0,0,0,h);
 for(const [f,c] of [[0,'#0a0f29'],[.28,'#191b43'],[.53,'#383061'],[.72,'#805078'],[.79,'#d68279'],[.8,'#382d58'],[1,'#0c1531']])gradient.addColorStop(f,c);
 rect(0,0,w,h,gradient);
 for(let i=0;i<w*h/410;i++){
   const x=pick(w),y=pick(horizon-18),r=rand();
   rect(x,y,1,1,r<.27?'#6c719e':r<.68?'#444a77':'#3a3d68');
   if(r>.962){rect(x-1,y,3,1,'#8d84b3');rect(x,y-1,1,3,'#9585b5');rect(x,y,1,1,'#fff3c2')}
 }
 // Cold low clouds, isolated hillside windows and ferry reflections.
 for(let i=0;i<32;i++){
   const x=pick(w),y=Math.floor(h*(.30+.4*rand()));const c=rand()>.5?'#dd8db11a':'#20194630';
   for(let j=0;j<5;j++)rect(x+pick(17)-9,y-pick(5),8+pick(30),1+pick(3),c);
 }
 for(let i=0;i<w;i++){
   const y=horizon-Math.floor((.04*Math.sin(i/26)+.025*Math.cos(i/8)+.1)*h)-pick(2);
   rect(i,y,1,horizon-y,'#302957');
   if(pick(3)===1)rect(i,y+pick(13),1,1,'#b67983');
 }
 for(let layer=0;layer<3;layer++){
   let x=-5;
   while(x<w){
     const ww=5+pick(11),hh=11+pick(Math.ceil(h*(.15+layer*.025))),y=horizon-hh;
     const wall=['#39345b','#25254b','#171c3d'][layer],edge=['#655176','#42365f','#343156'][layer];
     rect(x,y,ww,hh,wall);rect(x,y,ww,1,edge);
     if(pick(2)){rect(x+2,y-3,ww-4,3,wall);rect(x+3,y-4,ww-6,1,edge)}
     if(pick(3)===0){rect(x+ww-3,y-9,1,9,wall);rect(x+ww-3,y-9,1,1,'#ff7a79')}
     const win=['#e99b79','#728ad6','#ffc585','#f38487','#6e6ba5'][pick(5)];
     for(let iy=y+3;iy<horizon-1;iy+=3)for(let ix=x+1;ix<x+ww-1;ix+=3){
       if(pick(5)<2)rect(ix,iy,1+pick(2),1,pick(4)===0?'#ffc58c':win);
       else if(pick(3)===1)rect(ix,iy,1,1,edge);
     }
     for(let m=0;m<13;m++)rect(x+pick(ww)-1,horizon+pick(Math.max(2,h-horizon)),1+pick(5),1,win+'50');
     x+=ww+pick(4);
   }
 }
 rect(0,horizon,w,2,'#151b38');
 for(let x=0;x<w;x+=2+pick(7))rect(x,horizon,1+pick(4),1,pick(3)?'#77739c':'#ffc885');
 // Keep the skyline at the wings and the type in quiet water.
 const dim=ctx.createLinearGradient(0,0,w,0);
 const e=Math.max(.07,(w-1260/factor)/w/2);
 for(const [s,a] of [[0,.12],[Math.min(e*.55,.32),.24],[Math.min(e+.045,.4),.9],[.5,.96],[Math.max(.6,1-e-.045),.94],[Math.max(.68,1-e*.55),.26],[1,.12]])dim.addColorStop(s,'rgba(10,14,36,'+a+')');
 rect(0,Math.round(h*.23),w,h,dim);
 let veil=ctx.createLinearGradient(0,0,0,h);
 for(const [s,a] of [[0,.04],[.12,.22],[.229,.66],[.231,.45],[.5,.1],[.8,.25],[1,.40]])veil.addColorStop(s,'rgba(8,13,34,'+a+')');
 rect(0,0,w,h,veil);
 if(innerWidth<900)rect(0,Math.round(h*.23),w,h,'#070e23a0');
}
draw();
window.addEventListener('resize',()=>{clearTimeout(last);last=setTimeout(draw,100)});
})();
