(() => {
'use strict';
const $ = id => document.getElementById(id);
const {tracks,notes}=window.SP_ALBUM;
const V=$('film'), pane=$('player'), main=document.querySelector('.columns'), queue=$('queue'), list=$('tracks');
const mobile=matchMedia('(max-width:880px)');
const icon=(button,k)=>pixelIcon(button.querySelector('[data-i]'),k);
const label=(button,s,hint=s)=>{button.setAttribute('aria-label',s);button.title=hint};
const press=(button,v)=>button.setAttribute('aria-pressed',String(v));
const on=(id,f)=>$(id).addEventListener('click',f);
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const fmt=x=>{let n=Math.max(0,Math.floor(x||0));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')};
const len=t=>t.end-t.start;
const file=t=>'movies/'+t.file+'.mp4';
const origin='https://hamiguagua.github.io/soul-power/';
const pageUrl=t=>origin+'#'+t.id;
const get=(key,defaultValue)=>{try{const v=localStorage.getItem('spHK.'+key);return v===null?defaultValue:JSON.parse(v)}catch{return defaultValue}};
function save(key,v){try{localStorage.setItem('spHK.'+key,JSON.stringify(v));return true}catch{return false}}
const known=id=>tracks.some(t=>t.id===id);
const stored=get('saved',[]);
const saved=new Set((Array.isArray(stored)?stored:[]).filter(known));
let subOn=get('cc',true)!==false,mode=Number(get('order',0))||0;
if(![0,1,2].includes(mode))mode=0;
let t=tracks[2],query='',onlyFav=false,currentFile='',pending=null,transport=0,requested=false;
let loadingTimer,toastTimer,idleTimer;
let isSeeking=false,sectionEnded=false,fullscreenFallback=false,appleFull=false;
let nativeSub=null,queueOpener=null;
const orderModes=[['repeat','顺序播放'],['one','单曲循环'],['shuffle','随机播放']];
function el(tag,cls,text){
 const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;
}
function toast(text){clearTimeout(toastTimer);$('toast').textContent=text;toastTimer=setTimeout(()=>{$('toast').textContent=''},2100)}
function navIndex(){
 const id=location.hash.replace(/^#\/?/,'').toLowerCase();
 return tracks.find(v=>v.id===id)||tracks.find(v=>v.id==='03');
}
function showFav(){
 const s=saved.has(t.id);press($('fav'),s);icon($('fav'),s?'loved':'heart');label($('fav'),s?'取消收藏':'收藏这首歌');
 press($('savedBtn'),onlyFav);icon($('savedBtn'),onlyFav?'loved':'heart');
}
function syncMode(){
 const [k,n]=orderModes[mode];
 icon($('order'),k);label($('order'),n,n+'，点击切换播放方式');$('order').classList.toggle('mode',mode!==0);
}
function setCC(){
 press($('cc'),subOn);$('cc').title=(subOn?'关闭':'开启')+'中文字幕（C）';
 if(nativeSub)nativeSub.mode=appleFull&&subOn?'showing':'disabled';
 renderSub();
}
function renderSub(){
 let text='';
 if(subOn&&!appleFull&&$('still').hidden&&currentFile===t.file&&pending===null){
    const cues=window.SP_CAPTIONS[t.file],at=V.currentTime;
    let lo=0,hi=cues.length-1;
    while(lo<=hi){const mid=(lo+hi)>>1,s=cues[mid];if(at<s[0])hi=mid-1;else if(at>=s[1])lo=mid+1;else{text=s[2];break}}
 }
 if($('sub').textContent!==text)$('sub').textContent=text;
}
function iosText(){
 if(!window.VTTCue)return;
 if(!nativeSub)nativeSub=V.addTextTrack('subtitles','简体中文','zh');
 nativeSub.mode='hidden';
 if(nativeSub.cues)for(let i=nativeSub.cues.length-1;i>=0;i--)nativeSub.removeCue(nativeSub.cues[i]);
 for(const [from,to,body] of window.SP_CAPTIONS[t.file])nativeSub.addCue(new VTTCue(from,to,body));
 nativeSub.mode=appleFull&&subOn?'showing':'disabled';
}
function volumeState(){
 const muted=V.muted||V.volume===0;
 $('volume').value=muted?0:V.volume;
 $('volume').style.setProperty('--vol',(muted?0:V.volume)*100+'%');
 label($('mute'),muted?'取消静音':'静音',(muted?'取消静音':'静音')+'（M）');
 icon($('mute'),muted?'mute':V.volume<.45?'low':'sound');
}
function volumeToggle(){if(V.volume===0){V.volume=.8;V.muted=false}else V.muted=!V.muted;volumeState()}
function waiting(yes){
 clearTimeout(loadingTimer);
 if(yes){loadingTimer=setTimeout(()=>{if(requested&&!V.error){pane.classList.add('loadingOn');document.querySelector('.loading').hidden=false}},270)}
 else{document.querySelector('.loading').hidden=true;pane.classList.remove('loadingOn')}
}
function watch(){
 const play=!V.paused&&!V.ended&&!sectionEnded;
 pane.classList.toggle('isPlaying',play);
 document.body.classList.toggle('playing',play);
 label($('toggle'),play?'暂停':'播放',(play?'暂停':'播放')+'（空格）');icon($('toggle'),play?'pause':'play');
 $('screenToggle').setAttribute('aria-label',(play?'暂停':'播放')+'《'+t.title+'》');
 if(!play){pane.classList.remove('idle');waiting(false)}
 if('mediaSession' in navigator){
   try{navigator.mediaSession.playbackState=play?'playing':currentFile?'paused':'none'}catch{}
 }
}
function range(time){
 const n=clamp(time,0,len(t)),pc=n/len(t)*100;
 if(!isSeeking)$('seek').value=n;
 $('current').textContent=fmt(n);
 $('seek').setAttribute('aria-valuetext',fmt(n)+' / '+fmt(Math.round(len(t))));
 document.querySelector('.scrub').style.setProperty('--percent',pc+'%');
}
function cache(){
 let end=0;
 if(t.file===currentFile){
   for(let i=0;i<V.buffered.length;i++)if(V.buffered.start(i)<=V.currentTime+.4&&V.buffered.end(i)>V.currentTime)end=V.buffered.end(i)-t.start;
 }
 document.querySelector('.scrub').style.setProperty('--cache',clamp(end/len(t),0,1)*100+'%');
}
function sectionId(){
 const groups={'01':0,'02':0,'09a':2,'09b':2,'13a':3,'13b':3};
 return groups[t.id]===undefined?null:notes[groups[t.id]];
}
function bindMediaSession(){
 if('mediaSession' in navigator && window.MediaMetadata){
   try{
    navigator.mediaSession.metadata=new MediaMetadata({title:t.title,artist:t.artist,album:'Soul Power 2003 · 香港现场',artwork:[{src:new URL('covers/'+t.id+'.png',document.baseURI).href,type:'image/png'}]});
    for(const [a,h] of [['previoustrack',()=>step(-1)],['nexttrack',()=>step(1)],['play',()=>start()],['pause',()=>pause()]])navigator.mediaSession.setActionHandler(a,h);
   }catch{}
 }
}
function detail(){
 pane.dataset.id=t.id;
 $('title').textContent=t.title;
 $('title').classList.toggle('long',t.title.length>14);
 $('edition').textContent=t.version|| (t.artist!=='陶喆'?'与 Tension 合唱':'');
 $('performer').textContent=t.artist+' · '+(t.version||'香港现场');
 $('still').src='covers/'+t.id+'.png';$('still').alt='';
 $('introText').textContent=t.intro;$('hook').textContent=t.hook;$('storyText').textContent=t.copy;
 $('duration').textContent=fmt(Math.round(len(t)));$('seek').max=len(t);
 V.setAttribute('aria-label',t.artist+' · '+t.title);
 document.querySelector('.nowHint span').textContent=t.title;
 const m=sectionId();$('medley').hidden=!m;
 if(m)$('medley').querySelector('span').textContent='连唱手记 · '+m.hook;
 document.title=t.title+' · 陶喆 | Soul Power 2003 像素放映室';
 showFav();range(0);cache();watch();bindMediaSession();
}
function changeHash(id,replace=false){
 if(location.hash==='#'+id)return;
 try{history[replace?'replaceState':'pushState'](null,'','#'+id)}catch{location.hash=id}
}
function rowSet(){
 const clean=x=>x.toLowerCase().normalize('NFKC').replace(/[\s.,，:…’'·\-]/g,'');
 const q=clean(query);
 return tracks.filter(v=>(!onlyFav||saved.has(v.id))&&(!q||clean([v.id,v.title,v.version,v.artist,v.hook,v.file].join(' ')).includes(q)));
}
function selectInView(center=false){
 let row=list.querySelector('[aria-current="true"]');
 if(row){
   const top=row.offsetTop-list.offsetTop,btm=top+row.offsetHeight;
   if(center||top<list.scrollTop||btm>list.scrollTop+list.clientHeight)list.scrollTop=Math.max(0,top-(center?list.clientHeight*.34:70));
 }
}
function paint(){
 const rows=rowSet();let fragment=document.createDocumentFragment();
 rows.forEach((v)=>{
    const wrap=el('div','slot');wrap.setAttribute('role','listitem');
    const btn=el('button','track');btn.dataset.key=v.id;
    btn.setAttribute('aria-label','播放 '+v.title+(v.version?' '+v.version:'')+'，'+fmt(Math.round(len(v))));
    const no=el('span','num',v.id.toUpperCase());no.setAttribute('aria-hidden','true');
    if(v.id===t.id){
      btn.setAttribute('aria-current','true');no.innerHTML='<span class="meter"><i></i><i></i><i></i><i></i></span>';
    }
    const img=el('img');img.alt='';img.width=80;img.height=45;img.src='covers/'+v.id+'.png';img.decoding='async';img.loading='lazy';
    const info=el('span','trackName');
    info.append(el('strong','',v.title));
    const version=v.version||(v.artist!=='陶喆'?'与 Tension 合唱':'');
    if(version)info.append(el('small','',version));
    btn.append(no,img,info,el('span','len',fmt(Math.round(len(v)))));
    btn.addEventListener('click',()=>{choose(v);if(!$('searchBox').hidden)search(false)});
    wrap.append(btn);fragment.append(wrap);
 });
 const y=list.scrollTop;list.replaceChildren(fragment);list.scrollTop=y;
 $('count').textContent=rows.length;
 $('listTitle').textContent=onlyFav?'我的收藏':'播放列表';
 document.querySelector('.nothing').hidden=rows.length>0;
 document.querySelector('.nothing p').textContent=query?'没有找到对应的歌':'点歌名旁的爱心收藏这首歌';
 showFav();
}
function position(n){
 n=clamp(n,0,Math.max(0,len(t)-.03));sectionEnded=false;
 const absolute=t.start+n;
 pending=absolute;
 if(V.readyState>=1&&currentFile===t.file){
   try{V.currentTime=absolute;pending=null}catch{}
 }
 range(n);
}
function source(offset=0,force=false){
 const changed=force||t.file!==currentFile;
 $('problem').hidden=true;pane.classList.remove('broken');sectionEnded=false;
 if(changed){
   currentFile=t.file;
   V.poster='covers/'+t.id+'.png';
   V.src=file(t);
   V.preload='metadata';
   V.load();
 }
 position(offset);
 if(changed&&V.readyState===0){try{V.currentTime=t.start+offset}catch{}}
}
function failed(){
 if(!currentFile||!V.error||V.error.code===1)return;
 requested=false;waiting(false);$('still').hidden=false;
 pane.classList.add('broken');$('problem').hidden=false;
 watch();
}
function start(offset=null,force=false){
 const serial=++transport;
 if(force||t.file!==currentFile||V.error)source(offset??0,true);
 else if(offset!==null||V.ended||sectionEnded||V.currentTime>=t.end-.015)position(offset??0);
 requested=true;waiting(true);
 const promise=V.play();
 if(promise)promise.catch(e=>{
   if(serial!==transport||e.name==='AbortError')return;
   requested=false;waiting(false);watch();
   if(e.name==='NotAllowedError')toast('轻触画面继续播放');
   else if(V.error)failed();else toast('轻触播放重试');
 });
}
function pause(){transport++;requested=false;V.pause();watch()}
function toggle(){if(V.paused||V.ended||sectionEnded)start();else pause()}
function choose(v,auto=false,record=true,play=true,continuous=false){
 const fromKeys=list.contains(document.activeElement)&&!mobile.matches;
 const fromMobile=main.classList.contains('sheet');
 if(!auto)closeQueue(false);
 if(!continuous){
   pause();pending=null;isSeeking=false;sectionEnded=false;$('sub').textContent='';
   $('still').hidden=false;$('problem').hidden=true;pane.classList.remove('broken');
 }
 if(!continuous&&!play){
   currentFile='';V.removeAttribute('src');V.poster='covers/'+v.id+'.png';V.load();
 }
 sectionEnded=false;
 t=v;detail();paint();
 if(appleFull&&nativeSub)iosText();
 if(record)changeHash(t.id,auto);
 if(!continuous&&play)start(0);
 if(continuous){range(V.currentTime-t.start);renderSub()}
 if(!auto&&pane.getBoundingClientRect().top<0&&!isFull())window.scrollTo({top:0,behavior:'instant'});
 if(!auto&&fromMobile)$('openList').focus({preventScroll:true});
 requestAnimationFrame(()=>{
   if(!mobile.matches)selectInView();
   if(fromKeys&&!auto)list.querySelector('[aria-current=true]')?.focus({preventScroll:true});
 });
}
function step(direction,auto=false){
 const scope=onlyFav&&saved.size&&saved.has(t.id)?tracks.filter(v=>saved.has(v.id)):tracks;
 let n=scope.indexOf(t);
 if(n<0)n=0;
 if(auto&&mode===1){start(0);return}
 if(mode===2&&scope.length>1){
   n=(n+1+Math.floor(Math.random()*(scope.length-1)))%scope.length;
 }else{
   if(auto&&n===scope.length-1){
     pause();sectionEnded=true;range(len(t));watch();toast('这场演出放完了');return;
   }
   n=(n+direction+scope.length)%scope.length;
 }
 const v=scope[n],continuation=auto&&v.file===t.file&&Math.abs(v.start-t.end)<.08&&!V.paused;
 choose(v,auto,true,true,continuation);
}
function sync(){
 if(t.file!==currentFile||isSeeking||pending!==null||sectionEnded)return;
 const sec=V.currentTime-t.start;
 if(sec>=len(t)-.006&&t.end<V.duration-.15&&!V.paused&&!V.seeking){
    sectionEnded=true;step(1,true);sectionEnded=false;
    if(V.paused&&!requested)sectionEnded=true;
    return;
 }
 range(sec);renderSub();cache();
}
function jump(delta){
 let offset=clamp((currentFile===t.file?V.currentTime-t.start:0)+delta,0,len(t)-.03);
 if(currentFile!==t.file)start(offset);else position(offset);
}
function showQueue(){
 if(!mobile.matches){selectInView(true);return}
 if(!main.classList.contains('sheet'))queueOpener=document.activeElement;
 main.classList.add('sheet');$('shade').hidden=false;document.body.classList.add('locked');
 queue.setAttribute('role','dialog');queue.setAttribute('aria-modal','true');
 for(const x of document.querySelectorAll('.mast,.primary,footer'))x.inert=true;
 $('closeList').focus({preventScroll:true});requestAnimationFrame(()=>selectInView(true));
}
function closeQueue(restore=true){
 if(!main.classList.contains('sheet'))return;
 main.classList.remove('sheet');$('shade').hidden=true;document.body.classList.remove('locked');
 queue.removeAttribute('role');queue.removeAttribute('aria-modal');
 for(const x of document.querySelectorAll('.mast,.primary,footer'))x.inert=false;
 if(restore&&queueOpener)queueOpener.focus({preventScroll:true});
}
function search(open){
 $('searchBox').hidden=!open;$('searchBtn').setAttribute('aria-expanded',String(open));
 icon($('searchBtn'),open?'close':'search');label($('searchBtn'),open?'关闭搜索':'搜索歌曲');
 if(open){$('search').focus({preventScroll:true});$('search').select()}
 else{query='';$('search').value='';paint();selectInView(true)}
}
function popup(title){
 const pop=$('popup');$('popupTitle').textContent=title;$('popBody').replaceChildren();
 if(!pop.open)pop.showModal();
 $('popBody').scrollTop=0;$('closePop').focus({preventScroll:true});
 return $('popBody');
}
function sources(body,r){
 const ul=el('ul','refs');
 for(const [name,url] of r.refs){
   const item=el('li'),a=el('a','',name);
   a.href=url;a.target='_blank';a.rel='noopener noreferrer';item.append(a);ul.append(item);
 }
 body.append(ul);
}
function notePage(r){
 const body=popup(r.hook);
 body.append(el('h3','',r.title),el('p','',r.intro),el('p','storyQuote',r.copy));
 if(r.id){
   const b=el('button','listen','从连唱开头播放');
   b.onclick=()=>{$('popup').close();onlyFav=false;search(false);choose(tracks.find(z=>z.id===r.id))};
   body.append(b);
 }
 const back=el('button','moreNotes','查看全部演出手记');back.onclick=allNotes;
 body.append(el('br'),back);sources(body,r);
}
function allNotes(){
 const body=popup('演出手记');
 for(const [name,entries] of [['三段连唱',notes.filter(n=>n.id)],['场间谈话',notes.filter(n=>!n.id)]]){
  body.append(el('h3','noteTitle',name));
  for(const n of entries){
    const b=el('button','note');b.append(el('span','',n.hook),el('small','',n.chapter+'　'+n.title));
    b.onclick=()=>notePage(n);body.append(b);
  }
 }
}
async function clipboard(text,success){
 try{
    await navigator.clipboard.writeText(text);toast(success);return;
 }catch{}
 const box=popup('复制到剪贴板');
 const field=el('textarea','copyField');field.readOnly=true;field.rows=text.length>120?9:3;field.value=text;
 box.append(el('p','','已选中文字，可长按或使用复制快捷键。'),field);field.focus();field.select();
}
async function share(){
 const url=pageUrl(t);
 if(navigator.share&&mobile.matches){
   try{await navigator.share({title:document.title,text:t.hook+' | '+t.title,url});return}
   catch(e){if(e.name==='AbortError')return}
 }
 await clipboard(url,'已复制本曲链接');
}
function isFull(){return document.fullscreenElement===pane||fullscreenFallback||appleFull}
function syncFull(){
 const b=isFull();
 icon($('fullscreen'),b?'exit':'full');label($('fullscreen'),b?'退出全屏':'全屏',(b?'退出全屏':'全屏')+'（F）');
 if(!b){pane.classList.remove('idle');document.body.classList.remove('locked')}
}
function fallbackFull(){
 fullscreenFallback=!fullscreenFallback;
 pane.classList.toggle('isFull',fullscreenFallback);document.body.classList.toggle('locked',fullscreenFallback);
 syncFull();reveal();
}
async function full(){
 if(document.fullscreenElement){await document.exitFullscreen();return}
 if(fullscreenFallback){fallbackFull();return}
 if(pane.requestFullscreen){
   try{await pane.requestFullscreen();reveal();return}catch{}
 }
 if(V.webkitEnterFullscreen&&V.readyState>=1){
   try{iosText();V.webkitEnterFullscreen();return}catch{}
 }
 fallbackFull();
}
function reveal(){
 clearTimeout(idleTimer);pane.classList.remove('idle');
 if(isFull()&&!V.paused)idleTimer=setTimeout(()=>{if(isFull()&&!V.paused&&!isSeeking)pane.classList.add('idle')},3100);
}
on('screenToggle',()=>{if(isFull()&&pane.classList.contains('idle')&&matchMedia('(pointer:coarse)').matches)reveal();else toggle()});
on('toggle',toggle);on('next',()=>step(1));on('prev',()=>step(-1));on('retry',()=>start(0,true));
on('mute',volumeToggle);$('volume').oninput=()=>{V.volume=Number($('volume').value);V.muted=V.volume===0;save('volume',V.volume);volumeState()};
on('cc',()=>{subOn=!subOn;save('cc',subOn);setCC();if(!isFull())toast(subOn?'中文字幕已开启':'中文字幕已关闭')});
on('fullscreen',full);on('order',()=>{mode=(mode+1)%3;save('order',mode);syncMode();toast(orderModes[mode][1])});
on('share',share);on('copy',()=>clipboard(t.hook+' | '+t.title+'\n'+t.intro+'\n\n'+t.copy,'已复制简介和文案'));
on('fav',()=>{
 const added=!saved.has(t.id);if(added)saved.add(t.id);else saved.delete(t.id);
 const ok=save('saved',[...saved]);toast(added?ok?'已加入我的收藏':'已暂存到本页':'已取消收藏');
 if(onlyFav)paint();else showFav();
});
on('savedBtn',()=>{onlyFav=!onlyFav;search(false);showQueue()});
on('openList',()=>{onlyFav=false;search(false);showQueue()});on('closeList',()=>closeQueue());on('shade',()=>closeQueue());
document.querySelector('.backAll').onclick=()=>{onlyFav=false;search(false)};
on('searchBtn',()=>search($('searchBox').hidden));$('search').addEventListener('input',()=>{query=$('search').value.trim();paint();list.scrollTop=0});
on('notesBtn',allNotes);on('medley',()=>{if(sectionId())notePage(sectionId())});
on('refsBtn',()=>{const b=popup('歌曲资料');b.append(el('h3','',t.title),el('p','',t.intro));sources(b,t)});
on('closePop',()=>$('popup').close());
on('about',()=>{
 const b=popup('关于放映室');b.append(el('h3','','陶喆 · Soul Power 2003 香港现场'),
 el('p','','这是一间歌迷制作的像素放映室。27 支完整 MV 按演出顺序分成 30 个点播曲目。三组连唱可以从第二首直接开始，顺序播放时会保留原来的衔接。'),
 el('p','','歌曲简介来自发行资料和访谈，点简介末尾的图标可以查看出处。下方的像素故事是为这组画面写的虚构情节。《蝴蝶》为歌迷想象番外。'),
 el('p','','空格键播放或暂停，方向键前后跳转 5 秒，C 切换字幕，F 切换全屏。收藏只保存在当前浏览器。'),
 el('p','','演唱与录音等权利归原权利人。本站为非官方歌迷作品。'));
 const license=el('a','','像素字体授权');license.href='fonts/OFL.txt';license.target='_blank';license.rel='noopener';b.append(license);
});
$('popup').addEventListener('click',e=>{if(e.target===$('popup')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()}});
mobile.addEventListener('change',()=>{if(!mobile.matches){closeQueue(false);selectInView(true)}});
document.addEventListener('fullscreenchange',syncFull);
V.addEventListener('webkitbeginfullscreen',()=>{appleFull=true;setCC();syncFull()});
V.addEventListener('webkitendfullscreen',()=>{appleFull=false;setCC();syncFull()});
for(const e of ['pointermove','pointerdown','focusin'])pane.addEventListener(e,reveal);
V.onloadedmetadata=()=>{if(pending!==null&&t.file===currentFile){const at=pending;pending=null;if(Math.abs(at-V.currentTime)>.025)V.currentTime=at}cache()};
V.onloadeddata=()=>{if(currentFile===t.file&&pending===null&&V.currentTime>=t.start-.12&&!V.seeking&&requested)$('still').hidden=true};
V.onplaying=()=>{requested=true;waiting(false);$('still').hidden=true;watch();reveal();sync()};
V.onplay=watch;V.onpause=watch;V.onwaiting=()=>waiting(true);V.oncanplay=()=>waiting(false);
V.onprogress=cache;V.onvolumechange=volumeState;V.onerror=failed;V.ontimeupdate=sync;
V.onseeked=()=>{if(!V.error&&pending===null&&!isSeeking&&t.file===currentFile)$('still').hidden=true;waiting(false);sync()};
V.onended=()=>{if(!sectionEnded){sectionEnded=true;step(1,true)}};
if(V.requestVideoFrameCallback){
 const frame=()=>{
   if(!isSeeking&&!V.paused&&pending===null&&!sectionEnded&&currentFile===t.file){
      if(t.end<V.duration-.15&&V.currentTime>=t.end-.006)sync();
      else renderSub();
   }
   V.requestVideoFrameCallback(frame);
 };
 V.requestVideoFrameCallback(frame);
}
$('seek').oninput=()=>{isSeeking=true;range(+$('seek').value);cache()};
$('seek').onchange=()=>{
 const v=+$('seek').value;isSeeking=false;
 if(currentFile!==t.file)start(v);else{position(v);if(V.paused)$('still').hidden=false}
};
$('seek').onpointercancel=()=>{isSeeking=false;sync()};
$('seek').addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse')return;
 const box=e.target.getBoundingClientRect(),ratio=clamp((e.clientX-box.x)/box.width,0,1);
 $('hoverTime').hidden=false;$('hoverTime').textContent=fmt(len(t)*ratio);
 $('hoverTime').style.left=clamp(box.width*ratio,33,box.width-33)+'px';
});
$('seek').onpointerleave=()=>{$('hoverTime').hidden=true};
window.addEventListener('hashchange',()=>{if(location.hash==='#player')return;const v=navIndex();if(v.id!==t.id){onlyFav=false;search(false);choose(v,false,false,!V.paused)}});
document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();onlyFav=false;search(false);choose(tracks.find(x=>x.id==='03'),false,true,!V.paused);scrollTo(0,0)});
document.addEventListener('keydown',e=>{
 if($('popup').open||e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='Escape'){
   if(!$('searchBox').hidden){search(false);$('searchBtn').focus()}
   else if(main.classList.contains('sheet'))closeQueue();else if(fullscreenFallback)fallbackFull();return;
 }
 if(main.classList.contains('sheet')&&e.key==='Tab'){
   const opts=[...queue.querySelectorAll('button,input')].filter(i=>i.offsetWidth);
   if(e.shiftKey&&document.activeElement===opts[0]){opts.at(-1).focus();e.preventDefault()}
   else if(!e.shiftKey&&document.activeElement===opts.at(-1)){opts[0].focus();e.preventDefault()}
   return;
 }
 if(['INPUT','TEXTAREA'].includes(e.target.tagName)||main.classList.contains('sheet'))return;
 if(e.code==='Space'){if(e.target.closest('button,a'))return;e.preventDefault();toggle()}
 if(e.key==='ArrowLeft'){e.preventDefault();jump(-5)}
 if(e.key==='ArrowRight'){e.preventDefault();jump(5)}
 if(e.key.toLowerCase()==='m')volumeToggle();
 if(e.key.toLowerCase()==='c')$('cc').click();
 if(e.key.toLowerCase()==='f')full();
 if(e.key==='/'){e.preventDefault();showQueue();search(true)}
 reveal();
});
t=navIndex();
try{V.volume=clamp(Number(get('volume',.8)),0,1)}catch{}
V.poster='covers/'+t.id+'.png';
V.controls=false;volumeState();detail();paint();syncMode();setCC();syncFull();
requestAnimationFrame(()=>{if(!mobile.matches)selectInView()});
})();
