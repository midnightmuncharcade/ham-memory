
'use strict';
const BASE={games:0,completed:0,bestMs:null,bestMoves:null,totalMatches:0,unlocked:[],graduated:null,recipient:'',muted:false};
const $=id=>document.getElementById(id);
const roles=new Map(HAM_ROSTER.map(data=>[data.id,data]));
const count=roles.size, storageKey='ham-memory:1';
function load(){
 try{const raw=JSON.parse(localStorage.getItem(storageKey))||{};const data={...BASE,...raw};data.unlocked=[...new Set(Array.isArray(data.unlocked)?data.unlocked.filter(id=>roles.has(id)):[])];return data;}catch{return {...BASE,unlocked:[]};}
}
let saved=load();
const save=()=>{try{localStorage.setItem(storageKey,JSON.stringify(saved));}catch{}};
const create=(tag,cls,txt)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(txt!=null)n.textContent=txt;return n;};
const credit=c=>c.production+' ('+c.year+')';
const imageFor=(src,alt='')=>{const img=new Image();img.src=src;img.alt=alt;img.decoding='async';return img;};
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const formatTime=ms=>{const s=Math.floor(ms/1000),min=Math.floor(s/60);return String(min).padStart(2,'0')+':'+String(s%60).padStart(2,'0');};
const localDay=()=>{const d=new Date();return [d.getFullYear(),d.getMonth()+1,d.getDate()].map(n=>String(n).padStart(2,'0')).join('-');};
const displayDate=iso=>new Date(iso+'T12:00:00').toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'});
const cardBack='<svg class="card-logo" viewBox="0 0 64 72" aria-hidden="true" shape-rendering="crispEdges"><path fill="#b387a8" d="M13 4h38v1H13zM13 67h38v1H13zM5 12h1v47H5zm53 0h1v47h-1z"/><path fill="#ebc780" d="M9 8h5v2h-3v5H9zm42 0h4v7h-2v-5h-2zM9 57h2v5h3v2H9zm44 0h2v7h-4v-2h2zM31 7h2v6h-2zm-2 2h6v2h-6zm2 50h2v6h-2zm-2 2h6v2h-6zM17 24h2v6h-2zm-2 2h6v2h-6zm30 18h2v6h-2zm-2 2h6v2h-6z"/><path fill="#22132d" d="M26 19h15v4h4v14h-5v4h-6v7h-9V37h6v-4h6v-7h-9v5H19v-9h7zm-1 33h9v8h-9z"/><path fill="#f5ce85" d="M25 18h15v4h4v13h-5v4h-6v7h-8V36h6v-4h5v-6h-9v5h-8v-9h6zm0 32h8v8h-8z"/><path fill="#fff0bd" d="M25 19h14v2H25zm-5 4h2v6h-2zm6 28h6v2h-6z"/></svg>';
const silhouette='<svg class="shadow" viewBox="0 0 32 32" aria-hidden="true" shape-rendering="crispEdges"><path fill="currentColor" d="M11 3h11v2h4v4h2v9h-3v3h-4v4h5v3h4v4H2v-4h4v-3h6v-4H8v-4H6V9h2V5h3z"/><path fill="#d2a972" d="M2 7h2v5H2zM0 9h6v1H0zm25 13h7v1h-7zm3-3h1v7h-1z"/></svg>';
let audio=null,bus=null;
function syncMute(){$('soundLabel').textContent=saved.muted?'Sound off':'Sound on';$('mute').setAttribute('aria-pressed',saved.muted);if(bus)bus.gain.value=saved.muted?0:.32;}
const notes={
flip:[[293,0,.11,480]],
miss:[[238,0,.12,174],[174,.09,.12,120]],
match:[[430,0,.13,540],[645,.09,.18,680]],
unlock:[[405,0,.13,480],[606,.09,.16,630],[813,.18,.20,880]],
finish:[[392,0,.17],[494,.09,.17],[587,.18,.18],[784,.27,.3]],
graduate:[[262,0,.18],[392,.1,.18],[523,.2,.18],[659,.3,.18],[784,.4,.2],[1047,.52,.42]]
};
function sfx(kind){
 if(saved.muted)return;
 try{if(!audio){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audio=new AC();bus=audio.createGain();bus.gain.value=.32;bus.connect(audio.destination);}if(audio.state==='suspended')audio.resume().catch(()=>{});const now=audio.currentTime+.014;
 for(const [hz,off,len,end] of notes[kind]){const osc=audio.createOscillator(),gain=audio.createGain(),t=now+off;osc.type=kind==='miss'?'triangle':'square';osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(end||hz,t+len);gain.gain.setValueAtTime(.001,t);gain.gain.exponentialRampToValueAtTime(.11,t+.024);gain.gain.exponentialRampToValueAtTime(.001,t+len);osc.connect(gain);gain.connect(bus);osc.start(t);osc.stop(t+len+.015);}
 }catch{}
}
let game=null,evaluation=null,clock=null,toastTimer=null,gradTimer=null,confettiTimer=null,showingGallery=false;
const labels=['LET THE HAMISHING BEGIN!','A WILD HAMISH APPEARED!','DOUBLE HAMISH DETECTED!','HAMISH INTENSIFIES.','SO MANY HAMISHES, SO LITTLE TIME.','YOUR HAMISH KNOWLEDGE IS IMPRESSIVE.','ACADEMIC EXCELLENCE IN HAMISHOLOGY.'];
function announce(text){$('announce').textContent=text;}
function meters(){
 $('moves').textContent=game.moves;
 $('matches').textContent=game.matches+'/'+count;
 const value=formatTime(game.started===null?0:(game.ended??performance.now())-game.started);
 if($('time').textContent!==value)$('time').textContent=value;
}
function updateRecords(){
 $('bestTime').textContent=saved.bestMs===null?'—':formatTime(saved.bestMs);
 $('bestMoves').textContent=saved.bestMoves??'—';
 const collected=saved.unlocked.length, summary=collected+'/'+count+' Hamishes Collected';
 $('navCount').textContent=collected+'/'+count;$('asideProgress').textContent=summary;$('galleryProgress').textContent=summary;
 $('progress').max=count;$('progress').value=collected;
 $('diplomaOpen').hidden=!saved.graduated;
 if($('statsDialog').open)renderStats();
}
function shuffled(){
 const cards=HAM_ROSTER.flatMap(c=>[c.id,c.id]);
 for(let i=cards.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[cards[i],cards[j]]=[cards[j],cards[i]];}
 if(game&&cards.every((v,i)=>v===game.deck[i])){const j=cards.findIndex(x=>x!==cards[0]);if(j>0)[cards[0],cards[j]]=[cards[j],cards[0]];}
 return cards;
}
function hideToast(){clearTimeout(toastTimer);$('toast').hidden=true;}
function newGame(same=false,focus=false){
 clearInterval(clock);clearTimeout(evaluation);clearTimeout(gradTimer);clearTimeout(confettiTimer);
 $('confetti').replaceChildren();hideToast();
 game={deck:same&&game?game.deck.slice():shuffled(),started:null,ended:null,moves:0,matches:0,open:[],solved:new Set(),locked:false};
 $('completion').hidden=true;
 $('hint').textContent='Flip any card to start the clock.';
 const fragment=document.createDocumentFragment();
 game.deck.forEach((id,i)=>{
  const tile=create('button','tile');tile.type='button';tile.dataset.slot=i;tile.setAttribute('aria-pressed','false');tile.setAttribute('aria-label','Card '+(i+1)+', face down');
  tile.innerHTML='<span class="inner" aria-hidden="true"><span class="face back">'+cardBack+'</span><span class="face front"><span class="mark-badge">✓</span></span></span>';
  tile.querySelector('.front').prepend(imageFor(roles.get(id).image));
  tile.addEventListener('click',()=>flip(i));
  fragment.append(tile);
 });
 $('board').replaceChildren(fragment);$('board').removeAttribute('aria-busy');meters();
 if(focus){$('board').firstElementChild.focus({preventScroll:true});$('board').scrollIntoView({block:'nearest'});announce(same?'Same board restarted.':'New shuffled board ready.');}
}
function reflect(i,up){
 const tile=$('board').children[i],matched=game.solved.has(i);
 tile.classList.toggle('up',up);tile.classList.toggle('matched',matched);
 tile.setAttribute('aria-pressed',up);
 tile.setAttribute('aria-label','Card '+(i+1)+', '+(up?(matched?'matched: ':'')+roles.get(game.deck[i]).name:'face down'));
 if(matched)tile.setAttribute('aria-disabled','true');else tile.removeAttribute('aria-disabled');
}
function flip(i){
 if(game.ended!==null||game.locked||game.solved.has(i)||game.open.includes(i))return;
 if(game.started===null){game.started=performance.now();saved.games++;save();clock=setInterval(meters,120);}
 game.open.push(i);reflect(i,true);sfx('flip');
 if(game.open.length===1){$('hint').textContent='Now choose a second card.';return;}
 game.moves++;meters();
 const [a,b]=game.open;
 if(game.deck[a]!==game.deck[b]){
  game.locked=true;$('board').setAttribute('aria-busy','true');$('hint').textContent='Not a match. Keep looking!';
  const left=$('board').children[a],right=$('board').children[b];
  left.classList.add('miss');right.classList.add('miss');sfx('miss');announce('No match.');
  evaluation=setTimeout(()=>{
    left.classList.remove('miss');right.classList.remove('miss');reflect(a,false);reflect(b,false);
    game.open=[];game.locked=false;$('board').removeAttribute('aria-busy');$('hint').textContent='Choose two cards.';
  },740);
  return;
 }
 game.open=[];game.solved.add(a);game.solved.add(b);game.matches++;
 const finished=game.matches===count;
 if(finished)game.ended=performance.now();
 for(const n of [a,b]){reflect(n,true);$('board').children[n].classList.add('pulse');}
 saved.totalMatches++;
 const id=game.deck[a],unlocked=!saved.unlocked.includes(id);
 if(unlocked)saved.unlocked.push(id);
 const graduated=!saved.graduated&&saved.unlocked.length===count;
 if(graduated)saved.graduated=localDay();
 save();meters();updateRecords();
 if(showingGallery)renderGallery();
 notify(roles.get(id),unlocked);
 $('hint').textContent=finished?'All pairs found.':game.matches%3===0?labels[game.matches%labels.length]:'Choose two more cards.';
 sfx(unlocked?'unlock':'match');
 if(finished)finish(graduated);
}
function notify(c,isNew){
 clearTimeout(toastTimer);
 $('toastType').textContent=isNew?'MATCH FOUND! · NEW HAMISH UNLOCKED!':'MATCH FOUND!';
 $('toastName').textContent=c.name;$('toastCredit').textContent=credit(c);
 $('toast').hidden=false;
 announce((isNew?'Match found. New Hamish unlocked. ':'Match found. ')+c.name+', '+credit(c)+'.');
 toastTimer=setTimeout(hideToast,2100);
}
function finish(graduated){
 clearInterval(clock);
 const elapsed=game.ended-game.started, moves=game.moves;
 const recordTime=saved.bestMs===null||elapsed<saved.bestMs,recordMoves=saved.bestMoves===null||moves<saved.bestMoves;
 if(recordTime)saved.bestMs=elapsed;if(recordMoves)saved.bestMoves=moves;
 saved.completed++;save();updateRecords();meters();
 $('result').textContent='Finished in '+formatTime(elapsed)+' with '+moves+' moves.'+((recordTime||recordMoves)?' Personal record!':'');
 $('resultBest').textContent='Best time: '+formatTime(saved.bestMs)+' · Fewest moves: '+saved.bestMoves;
 $('completion').hidden=false;
 if(!showingGallery){$('completionTitle').focus({preventScroll:true});$('completion').scrollIntoView({block:'nearest'});}
 party(graduated?74:40);sfx('finish');
 if(graduated){gradTimer=setTimeout(()=>{if(!saved.graduated)return;openDiploma(true);},1750);}
}
function party(amount){
 if(reduced.matches)return;
 clearTimeout(confettiTimer);const box=$('confetti');box.replaceChildren();
 const frag=document.createDocumentFragment(),colors=['#f6d68e','#eaa5d9','#b391df','#eed9a8','#ffeac0'];
 for(let i=0;i<amount;i++){const p=create('i',i%3===0?'star':'');p.style.cssText='--x:'+Math.random()*100+'%;--c:'+colors[i%colors.length]+';--dur:'+(1.6+Math.random()*2)+'s;--wait:'+Math.random()*.6+'s';frag.append(p);}
 box.append(frag);confettiTimer=setTimeout(()=>box.replaceChildren(),4300);
}
function renderGallery(){
 const frag=document.createDocumentFragment();
 HAM_ROSTER.forEach((c,i)=>{
   const u=saved.unlocked.includes(c.id),card=create('article','collect'+(u?' unlocked':''));card.dataset.uid=u?c.id:'locked';
   const caption=create('p','overline','NO. '+String(i+1).padStart(2,'0')+(u?' · COLLECTED':' · LOCKED'));
   const art=create('div','collect-art');
   if(u){const im=imageFor(c.image,'Pixel-art portrait of '+c.name);im.loading='lazy';art.append(im);}else art.innerHTML=silhouette;
   card.append(caption,art,create('h2','',u?c.name:'Unknown Hamish'),create('p','',u?c.production:'Match this pair to reveal.'),create('p','year',u?c.year:'✦'));frag.append(card);
 });
 $('collection').replaceChildren(frag);updateRecords();
}
function navigate(focus=false){
 showingGallery=location.hash==='#multiverse';
 $('arcade').hidden=showingGallery;$('gallery').hidden=!showingGallery;
 for(const [id,on] of [['gameNav',!showingGallery],['galleryNav',showingGallery]]){const el=$(id);if(on)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');}
 if(showingGallery)renderGallery();
 if(focus){window.scrollTo(0,0);const heading=document.querySelector(showingGallery?'#gallery h1':'#arcade h1');heading.tabIndex=-1;heading.focus({preventScroll:true});}
}
const recipient=()=>($('recipient').value.trim()||'Esteemed Hamish Scholar');
function openDiploma(celebrate=false){
 if(!saved.graduated)return;
 $('recipient').value=saved.recipient;$('previewName').textContent=recipient();
 $('gradDate').textContent=displayDate(saved.graduated);$('downloadStatus').textContent='';
 if(!$('diploma').open)$('diploma').showModal();
 if(celebrate){party(70);sfx('graduate');}
}
function renderStats(){
 const labels=[['Games played',saved.games],['Games completed',saved.completed],['Fastest completion',saved.bestMs===null?'—':formatTime(saved.bestMs)],['Fewest moves',saved.bestMoves??'—'],['Total successful matches',saved.totalMatches],['Characters collected',saved.unlocked.length+'/'+count],['Graduation',saved.graduated?displayDate(saved.graduated):'Not yet']];
 $('statsList').replaceChildren(...labels.map(([k,v])=>{const box=create('div');box.append(create('dt','',k),create('dd','',v));return box;}));
}
function drawDiploma(){
 const can=document.createElement('canvas');can.width=2000;can.height=1600;
 const g=can.getContext('2d'),W=can.width,H=can.height;
 const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 const stroke=(x,y,w,h,c,line)=>{g.strokeStyle=c;g.lineWidth=line;g.strokeRect(x,y,w,h);};
 const text=(str,x,y,s,css='bold',font='Georgia,serif',color='#43294e',max=1720)=>{g.fillStyle=color;g.textAlign='center';g.font=css+' '+s+'px '+font;while(g.measureText(str).width>max&&s>15){s-=2;g.font=css+' '+s+'px '+font;}g.fillText(str,x,y);};
 const ornament=(x,y,u)=>{for(const [a,b,w,h] of [[-4,-1,9,3],[-1,-4,3,9],[-2,-2,5,5]])fill(x+a*u,y+b*u,w*u,h*u,'#b08a54');};
 const paper=g.createLinearGradient(0,0,W,H);paper.addColorStop(0,'#fdf0d0');paper.addColorStop(.5,'#fff8e8');paper.addColorStop(1,'#ead2a5');
 fill(0,0,W,H,'#261739');fill(49,49,W-98,H-98,paper);stroke(29,29,W-58,H-58,'#e8be78',6);stroke(68,68,W-136,H-136,'#6f4779',13);stroke(92,92,W-184,H-184,'#b08a54',3);stroke(111,111,W-222,H-222,'#b08a54',2);stroke(132,132,W-264,H-264,'#8e627a',2);
 for(let x=155;x<1850;x+=54){fill(x,94,5,5,'#694975');fill(x,H-99,5,5,'#694975');}
 for(let y=154;y<1450;y+=54){fill(94,y,5,5,'#694975');fill(W-99,y,5,5,'#694975');}
 for(const x of [126,1874])for(const y of [126,1474]){fill(x-31,y-31,62,62,'#543568');ornament(x,y,5);}
 const mono='ui-monospace,monospace';
 text('THE UNIVERSITY OF THE HAMISH MULTIVERSE',1000,225,44,'bold',mono);
 text('F A C U L T Y   O F   U N N E C E S S A R Y   S T U D I E S',1000,287,25,'bold',mono,'#6c4c70');
 ornament(1000,357,5);fill(570,357,363,2,'#b08a54');fill(1067,357,363,2,'#b08a54');
 text('Doctor of Philosophy',1000,508,110);text('in Hamish Studies',1000,628,105);
 text('is hereby awarded to',1000,733,43,'italic');
 text(recipient(),1000,855,91,'italic','Georgia,serif','#653e6f',1510);
 fill(435,896,1130,2,'#b08a54');
 text('Certified Master of the Hamish Multiverse',1000,977,53);
 text('Awarded '+displayDate(saved.graduated),1000,1050,37,'normal');
 const art=$('board').querySelectorAll('img'),size=113;
 g.imageSmoothingEnabled=false;
 HAM_ROSTER.forEach((c,i)=>{
   const src=art[game.deck.indexOf(c.id)];if(location.protocol==='file:'||!src?.complete||!src.naturalWidth)return;
   const x=218+i*162,y=1129,ratio=Math.min(size/src.naturalWidth,size/src.naturalHeight),w=Math.round(src.naturalWidth*ratio),h=Math.round(src.naturalHeight*ratio);
   fill(x-5,y-5,size+10,size+10,'#59366a');stroke(x-7,y-7,size+14,size+14,'#b08a54',3);g.drawImage(src,x+(size-w)/2,y+(size-h)/2,w,h);
 });
 const seal=$('diploma').querySelector('.seal');
 if(location.protocol!=='file:'&&seal.complete&&seal.naturalWidth)g.drawImage(seal,937,1270,126,126);
 ornament(870,1334,4);ornament(1130,1334,4);
 text('FICTIONAL FAN-GAME CERTIFICATE · NOT AN ACADEMIC CREDENTIAL',1000,1440,26,'bold',mono,'#674969');
 return can;
}
function download(){
 if(!saved.graduated)return;
 const btn=$('download');btn.disabled=true;$('downloadStatus').textContent='Preparing your diploma…';
 try{
 const canvas=drawDiploma();
 canvas.toBlob(blob=>{
  if(!blob){btn.disabled=false;$('downloadStatus').textContent='Unable to create PNG. Try again.';return;}
  const a=create('a');a.href=URL.createObjectURL(blob);a.download='ham-memory-diploma.png';document.body.append(a);a.click();a.remove();const url=a.href;setTimeout(()=>URL.revokeObjectURL(url),60000);btn.disabled=false;$('downloadStatus').textContent='Your diploma is ready.';
 },'image/png');
 }catch{btn.disabled=false;$('downloadStatus').textContent='Unable to create PNG. Try again.';}
}
$('board').addEventListener('keydown',e=>{
 const tile=e.target.closest('.tile');if(!tile)return;
 const cols=getComputedStyle($('board')).gridTemplateColumns.split(' ').length;
 const i=Number(tile.dataset.slot),j={ArrowLeft:i%cols?i-1:i,ArrowRight:i%cols<cols-1?i+1:i,ArrowUp:i-cols,ArrowDown:i+cols,Home:0,End:game.deck.length-1}[e.key];
 if(j!==undefined){e.preventDefault();$('board').children[j]?.focus();}
});
$('mute').onclick=()=>{saved.muted=!saved.muted;save();syncMute();if(!saved.muted)sfx('flip');};
$('restart').onclick=()=>newGame(true,true);
$('new').onclick=$('replay').onclick=()=>newGame(false,true);
$('diplomaOpen').onclick=()=>openDiploma();
$('recipient').oninput=()=>{saved.recipient=$('recipient').value;save();$('previewName').textContent=recipient();};
$('download').onclick=download;
$('statsOpen').onclick=()=>{renderStats();$('statsDialog').showModal();};
$('resetOpen').onclick=()=>{$('resetDialog').returnValue='cancel';$('resetDialog').showModal();};
$('resetDialog').onclose=()=>{
 if($('resetDialog').returnValue!=='reset')return;
 const muted=saved.muted;saved={...BASE,unlocked:[],muted};save();updateRecords();$('statsDialog').close();newGame(false,true);renderGallery();announce('Statistics and collection cleared.');
};
window.addEventListener('hashchange',()=>navigate(true));
syncMute();updateRecords();newGame();navigate();

