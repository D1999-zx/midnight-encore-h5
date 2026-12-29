'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const chars=[
 ['乔伊',30,'飞牌连击','锁定最前方的白面客，返场连发五张牌。',.72,14,'#ffd282'],
 ['叶澜',40,'折扇风墙','扇风减速，返场立起风墙，阻挡整路 3 秒。',1,13,'#8fffe1'],
 ['白弦',50,'弦音贯穿','琴声穿透整队，返场释放强音，横扫全路。',1.44,23,'#f4afff'],
 ['沈绯',40,'红玫瑰声浪','每三击推出一道声浪。返场时击退全路敌人。',1.04,18,'#ff748b'],
 ['洛镜',40,'折光镜像','借邻路搭档的招式。返场时叠加两次镜像。',1.06,20,'#9edfff']
];
const lanes=['上路','中路','下路'],actNames=['红山茶','镜中人','自由返场'],names=chars.map(c=>c[0]);
const art=i=>'assets/'+i+'.webp', actor=i=>art('actor'+i), face=i=>i===4?art('lead1'):art('card'+i);
const key='cabaret:v1', music=$('#music'), board=$('#board'), modal=$('#modal'), cvs=$('#fx'), ct=cvs.getContext('2d'), runner=new Image();runner.src=actor(5);const run=new Image();run.src=art('run');
let book={won:[false,false],stars:[0,0],reply:[-1,-1],music:true,speed:1},saved=true;
try{Object.assign(book,JSON.parse(localStorage.getItem(key)||'{}'))}catch{saved=false}
function save(){try{localStorage.setItem(key,JSON.stringify(book))}catch{saved=false}}
// Skipping grants a preview in this tab, never a scored win.
const demoKey=key+':demo';
const blankDemo=()=>({active:[false,false],cuts:[0,0,0,0,0],reply:[-1,-1]});
let demo=blankDemo();
try{
 const prior=JSON.parse(sessionStorage.getItem(demoKey));
 if(prior?.active?.length===2&&prior?.cuts?.length===5&&prior?.reply?.length===2)demo=prior
}catch{}
const accessible=n=>book.won[n]||demo.active[n];
const progressFor=n=>demo.active[n]?demo:book;
function saveDemo(){
 try{if(demo.active.some(Boolean))sessionStorage.setItem(demoKey,JSON.stringify(demo));else sessionStorage.removeItem(demoKey)}catch{}
}
function saveLog(log){if(log===demo)saveDemo();else save()}
function previewNight(n){
 if(n>=2||demo.active[n])return;
 demo.active[n]=true;demo.reply[n]=book.reply[n];
 for(let i=0;i<5;i++)if(filmNight(i)===n)demo.cuts[i]=book.cuts[i];
 saveDemo()
}
function leaveDemo(){
 demo=blankDemo();saveDemo();returnScene=null;
 try{history.replaceState(null,'',location.href.split('#')[0])}catch{}
 reset(0);say('演示已结束，已恢复正式记录',2.5)
}
function skipNight(){
 if(!hall.hidden||!['ready','play','break','pause','lost'].includes(mode))return;
 const n=G.n;
 previewNight(n);press=null;focus=-1;acc=0;guide=0;returnScene=null;
 const title=n===2?'自由返场结束':names[n+3]+'加入阵容';
 const summary=n===0?'可体验四人影片与沈绯邀约':n===1?'可体验洛镜影片、邀约与自由返场':'可回看已开放的影片';
 const films=n===0?'观看四人影片':n===1?(accessible(0)?'观看全部五人影片':'观看洛镜影片'):'私人放映厅';
 const actions=n<2?btn('story'+n,n?'走进化妆间':'赴约 · 最后一盏灯')+btn('next',n?'试用洛镜 · 自由返场':'带沈绯进入第二夜'):btn('again','再演一场');
 scene('win',n===1?'look3':'look1','<div class="demoTag">演示跳关 · '+actNames[n]+'</div><h2 class="big">'+title+'</h2><p>'+summary+'</p><p class="demoNote">本次跳过不计入通关成绩</p>'+btn('hall',films+'　›',true)+actions+textBtn('select','选择夜场'));
 endLine(true)
}
function bgm(){music.volume=mode==='story'?.24:.32;if(!$('#hall').hidden){music.pause();return}if(book.music&&!document.hidden&&mode!=='pause'&&mode!=='team'&&mode!=='select')music.play().catch(()=>{});else music.pause()}
const cues=['click','chime','win'].map(n=>new Audio('assets/'+n+'.wav'));
function cue(i){if(!book.music)return;let a=cues[i];a.volume=[.29,.35,.47][i];a.currentTime=0;a.play().catch(()=>{})}
let G,mode='ready',prev,teamDraft,slot,tipTime=0,portraitTime=0,guide=0,focus=-1,press=null,frameTime=0;
let points=[],trails=[],ink=[],viewW=0,viewH=0;
const eTypes={
 n:[100,10,1,'白面客'],f:[84,17,.86,'疾行'],h:[195,7.5,1.15,'重甲'],b:[300,6.2,1.24,'首领']
};
// Each entry encodes spawn time, lane and enemy archetype. A pair of digits without a type is a regular guest.
const scripts=[
 [
 '0u 0m 1.6d 2.8m 4u 5m 6d 9d 11m 13u 15m 17df 18u 19d',
 '0mh 0d 0u 2m 3df 4uf 6m 7d 8u 10uh 11m 11d 13d 14mf 15u 17m 18d 19uf',
 '0dh 0m 0u 2d 3d 4mf 5u 6m 6d 7uh 9d 10mf 10u 11db 12m 13d 14uf 16m 16d 17u 18df'
 ],[
 '0m 0u 1d 2.5mf 3.5mf 4df 6u 6m 7d 8d 9uh 11m 12mf 13d 14u 15df 17m 17uf 18d',
 '0uh 0dh 0m 2u 3mf 3.5mf 4d 5d 6u 7mh 8m 9d 9uf 10u 11dh 12mf 14u 14m 15d 16df 17uf 18m 19d',
 '0uh 0m 0dh 1m 2m 3u 4df 5uf 5mf 6d 7uh 7d 8m 9mb 10d 10uf 11d 12mf 13u 14dh 14m 15d 16uf 17u 17mf 18d 19d'
 ]];
function waves(){const set=scripts[G.n?1:0][G.wave];
 G.q=set.split(' ').map(word=>{const [,at,r,t]=word.match(/^([\d.]+)([umd])([fhb]?)$/);return {at:+at,r:'umd'.indexOf(r),t:t||'n'}});
 G.recent=0;if(G.manual&&!G.wave){G.q.forEach(o=>{if(o.at<15&&G.cast[o.r]<0)o.at=15+o.at*.42});G.q.sort((a,b)=>a.at-b.at)}G.spawned=0;G.total=G.q.length;G.time=0;G.earned=false;G.lightTime=0;G.stop=0;G.support=.38;G.wall=[0,0,0];G.pulse=0;G.foes=[];G.casualties=0;
}
function spawn(o){
 const [life,speed,size]=eTypes[o.t],wave=G.wave; if(o.t==='b')announce('boss');
 let hp=life*(G.n?[.78,.87,.91][wave]:[.90,.93,1.01][wave]);
 if(G.manual&&!G.wave&&o.at<15)hp*=.66;
 if(G.manual&&G.n&&G.wave===2)hp*=.94;
 const opening=!wave&&o.at<.5&&!G.manual;
 G.foes.push({...o,x:opening?64+o.r*5:102,id:++G.spawned,hp,hp0:hp,size,speed,slow:0,freeze:0,hit:0,fall:0});
}
function side(r){return G.foes.filter(o=>o.r===r&&o.hp>0).sort((a,b)=>a.x-b.x)}
function flash(r,txt,tone='#ffe7ac',x=41){ink.push({r,txt,tone,x,age:0})}
function spark(r,x,color,count=7){
 for(let i=0;i<count;i++){const rad=Math.random()*6.283,sp=5+Math.random()*17;points.push({r,x,y:.54,dx:Math.cos(rad)*sp,dy:Math.sin(rad)*sp/24,age:0,color})}
}
function hit(o,v,c,push=0){if(o.hp<=0)return;o.hp-=v;o.hit=.135;
 o.x=Math.min(105,o.x+push*(o.t==='b'?.12:o.t==='h'?.55:1));spark(o.r,o.x,c,4);
 if(o.hp<=0){spark(o.r,o.x,c,13);G.kills++;G.casualties++}
}
function attack(r,type,v,skill=false,assist=false){
 let list=side(r);if(!list.length&&!skill)return;
 const c=chars[type][6],first=list[0],dest=first?first.x:90;
 const seq=(G.hits[r]||0);
 let drawtype=type;
 if(type===4&&!assist){let near=[r-1,r+1].map(i=>G.cast[i]).filter(i=>i>=0&&i!==4);drawtype=near[seq%near.length]??0}
 const pierce=drawtype===2||drawtype===3||skill&&type!==0;
 trails.push({r,type:drawtype,from:27,to:pierce?106:Math.max(29,dest),c,age:0,skill,assist});
 if(skill){
  if(type===1){G.wall[r]=3;list.forEach(o=>hit(o,v*.4,c,4))}
  else if(type===0){for(let i=0;i<5;i++){let o=list.find(e=>e.hp>0);if(o)hit(o,v/5,c)}}
  else list.forEach(o=>hit(o,v,c,type===3?17:0));
  flash(r,['五连击','风墙 · 3秒','弦音贯穿','玫瑰声浪','双重镜像'][type],c,43);
  return;
 }
 if(!first)return;
 if(drawtype===2)list.forEach(o=>hit(o,v,c));
 else if(drawtype===3){const send=assist||seq%3===0;list.forEach((o,i)=>hit(o,v*(i?(send?.72:.22):1),c,send?(assist?4:5):0))}
 else if(drawtype===1){first.slow=1.45;hit(first,v,c);if(G.up[r]&&list.length>1){list[1].slow=1;hit(list[1],v*.54,c)}}
 else hit(first,v,c);
}
function castLight(r){
 if(r===G.lamp)return;
 const old=G.lamp,filled=G.lightTime>=3&&G.cast[old]>=0,had=side(old).length||G.recent>0;
 cue(filled&&had?1:0);if(filled){
  const type=G.cast[old];
  attack(old,type,[62,43,54,41,61][type]*(1+.24*G.up[old]),true);
  if(had){
   G.combos++;if(!G.earned){
    G.earned=true;G.stars++;pose(true);
    say(G.n===1?['看，镜子也会记住你。','这一束光，借我两次。','好戏，还在镜子后面。'][G.stars-1]:['接得漂亮。','别眨眼，听这一句。','先别走，等我谢幕。'][G.stars-1],2.5);
   }
   if(old===1&&r===0&&type===1&&side(0).length)G.saved=true;
  }
 }
 G.lamp=r;G.recent=0;G.lightTime=0;G.pulse=.4;
 const target=side(r)[0];
 const crisis=target&&(target.x-19)/target.speed<2.8&&G.stop<=0;
 if(crisis)announce('save',G.cast[r]>=0?G.cast[r]:chief(),r);
 else if(filled)announce('full',G.cast[old],old);
 else if(G.cast[r]>=0)announce('light',G.cast[r],r);
 if(G.stop<=0&&target){target.freeze=target.t==='b'?.35:1;G.stop=5;flash(r,'定身', '#fff1b5',Math.max(46,target.x-5))}
 
 if(filled&&had&&G.earned&&portraitTime<=0)pose(false);
 markLanes();hud()
}
function tick(dt){
 if(mode==='break'){G.delay-=dt;if(G.delay<=0)continueWave();else $('#go').textContent='继续 '+Math.ceil(G.delay);return}
 if(mode!=='play')return;
 G.time+=dt;G.wallet+=dt*2;G.stop=Math.max(0,G.stop-dt);G.pulse=Math.max(0,G.pulse-dt);G.totalTime+=dt;
 if(G.cast[G.lamp]>=0)G.lightTime=Math.min(3,G.lightTime+dt);
 while(G.q.length&&G.q[0].at<=G.time)spawn(G.q.shift());
 G.recent=side(G.lamp).length?1.4:G.recent-dt;
 for(let r=0;r<3;r++){
  G.wall[r]=Math.max(0,G.wall[r]-dt);
  let id=G.cast[r];if(id<0)continue;
  G.cd[r]-=dt;
  if(G.cd[r]<=0&&side(r).length){
   G.hits[r]++;G.cd[r]=chars[id][4];attack(r,id,chars[id][5]*(1+G.up[r]*.36));
  }
 }
 G.support-=dt;
 const L=G.lamp,copy=G.cast[L];
 if(G.support<=0&&side(L).length){
  if(G.n!==1)attack(L,3,15,false,true);
  else attack(L,copy<0?4:copy,(copy<0?16:chars[copy][5]*1.05),false,true);
  G.support=G.n? .92:1.14;
 }
 for(const o of G.foes){
  if(o.hp<=0){o.fall+=dt;continue}
  o.hit-=dt;o.slow-=dt;o.freeze-=dt;
  if(o.freeze<=0){o.stride=(o.stride||0)+dt*(o.slow>0?6:o.t==='f'?16:10);o.x-=dt*o.speed*(o.slow>0?.53:1);
   if(G.wall[o.r]>0&&o.t!=='b')o.x=Math.max(o.x,32)}
  if(!o.warned&&o.x>19&&(o.x-19)/o.speed<2.55&&o.freeze<=0&&!(G.wall[o.r]>0&&o.t!=='b')){
   o.warned=true;announce('danger',G.cast[o.r]>=0?G.cast[o.r]:chief(),o.r)
  }
  if(o.x<=19){G.life=Math.max(0,G.life-(o.t==='b'?3:1));o.hp=0;o.fall=1;
   flash(o.r,o.t==='b'?'首领越线':'−1 ♥','#ff8791',30);
   if(G.life===0){lost();return}announce('hit')}
 }
 G.foes=G.foes.filter(o=>o.fall<.26);
 if(!G.q.length&&!G.foes.length){
  if(G.wave===2){win();return}
  mode='break';announce('break');G.delay=5;G.lightTime=0;G.recent=0;G.wall=[0,0,0];points=[];trails=[];ink=[];focus=-1;markLanes();$('#go').hidden=false;$('#go').textContent='继续 5';
  say('第 '+(G.wave+1)+' 波守住了，下一波'+(G.wave===1?(G.n?'中路':'下路')+'有首领':'会有疾行客'),4);
  hud();showCards();return;
 }
 if(!G.n&&!G.wave){if(G.time>=3.1&&guide===0){guide=1;if(!G.stars)say('灯圈蓄满了，点另一路释放返场技',4)}
 if(G.time>=10&&guide===1){guide=2;if(!G.up.some(Boolean))say('点下方已上场的角色卡，消耗票券强化',3.4)}}
 for(const o of [...points,...trails,...ink])o.age+=dt;
 points=points.filter(o=>o.age<.5);trails=trails.filter(o=>o.age<.57);ink=ink.filter(o=>o.age<.95);
}
function say(text,sec=2){$('#subtitle').textContent=text;$('#subtitle').classList.toggle('show',!!text);tipTime=sec}
function pose(full){portraitTime=full?2.3:.9;const p=$('#pose');
 p.style.backgroundImage='url('+art('look'+((G.n===1?2:0)+(G.stars>=3?1:0)))+')';p.classList.add('active');
 const a=$('.sheen');a.classList.remove('flash');void a.offsetWidth;a.classList.add('flash')}
function markLanes(){
 $$('.lane').forEach((l,r)=>{l.classList.toggle('lit',G.lamp===r);l.classList.toggle('target',focus>=0);
 const i=G.cast[r],im=l.querySelector('.woman');im.hidden=i<0;if(i>=0)im.src=actor(i);l.querySelector('.empty').hidden=i>=0;
 l.setAttribute('aria-label',lanes[r]+(i<0?'空位':names[i])+(G.lamp===r?' · 追光':''))})
}
function hearts(){return [0,1,2].map(i=>'<svg viewBox="0 0 24 24" class="'+(i>=G.life?'lost':'')+'"><path d="M12 21 C10 19 1 13 1 7.6 C1 1 8 .1 12 5.2 C16 .1 23 1 23 7.6 C23 13 14 19 12 21Z" fill="#f62c47" stroke="#ffb198" stroke-width="1.3"/></svg>').join('')}
function hud(){
 const ready=mode==='ready',br=mode==='break',r=G.lamp;$('#reel').hidden=!ready;
 let set=(q,h)=>{if($(q)._html!==h){$(q)._html=h;$(q).innerHTML=h}};
 set('#lives',hearts());set('#chapter',(G.n===2?'返 场':'第 '+(G.n+1)+' 夜')+'<em>'+(G.wave+1)+' / 3</em>');
 set('#star',names[G.n===1?4:3]+[1,2,3].map(i=>'<b class="'+(i<=G.stars?'on':'')+'"></b>').join(''));
 set('#money',String(Math.floor(G.wallet+.0001)));set('#speed',book.speed+'×');
 $('#progress').style.width=(G.casualties/G.total*100)+'%';
 $('#message').classList.toggle('ready',ready||br);
 let msg=ready?(G.manual?'点卡片布阵':'点任一路'):br?'可调整站位':G.cast[r]<0?'选卡后点空位上阵':G.lightTime>=3?'✦ 移灯放返场技':lanes[r]+'追光 · '+Math.ceil((3-G.lightTime)*10)/10+'s';
 if(mode==='play'&&G.stop>0&&!focusActive())msg+='　定身 '+Math.ceil(G.stop)+'s';
 if(focusActive())msg='选择'+names[G.team[focus]]+'的站位';
 set('#message',msg);$('#go').hidden=!(ready||br);if(ready)$('#go').innerHTML='开演 <span>▶</span>';
 $('#team').textContent=mode==='play'?'技能表':'布 阵';
 $$('.lamp').forEach((l,i)=>{l.style.setProperty('--fill',(i===r?G.lightTime/3:0)*100+'%');l.classList.toggle('hot',i===r&&G.lightTime>=3)});
 $$('#bells i').forEach((el,i)=>{let e=side(i)[0],t=e&&(e.x-19)/e.speed;el.hidden=mode!=='play'||!e||t>2.7||e.freeze>0||G.wall[i]>0&&e.t!=='b';
 if(!el.hidden)el.textContent=e.t==='b'?'首领逼近':'即将越线'});
 showCards()
}
function focusActive(){return focus>=0}
function cost(i){const r=G.cast.indexOf(i);return chars[i][1]+(r>=0?G.up[r]*25:0)}
function showCards(){
 let sig=JSON.stringify([G.team,G.cast,G.up,G.team.map(i=>G.wallet+.001>=cost(i)),focus]);if($('#cards').dataset.sig===sig)return;
 $('#cards').dataset.sig=sig;
 $('#cards').innerHTML=G.team.map((i,k)=>{
 const r=G.cast.indexOf(i),u=G.up[r]||0,price=cost(i),max=u===2,dim=!max&&G.wallet+.001<price;
 return '<button class="card '+(dim?'dim ':'')+(focus===k?'chosen ':'')+(i===4?'alt':'')+'" data-card="'+k+'" aria-label="'+names[i]+(r<0?'部署':max?'已满级':'强化')+'"><img src="'+face(i)+'" alt="">'+(u||r<0?'<span class="badge">'+(r<0?'未上场':'★'.repeat(u))+'</span>':'')+'<span class="price" '+(!u&&r>=0&&i!==4?'hidden':'')+'>'+(max?'<small>已满级</small>':(r<0?'<small>上阵</small>':'')+price)+'</span></button>'}).join('')
}
function fit(){
 const scale=Math.min(devicePixelRatio*1.25+1,3);
 viewW=board.clientWidth;viewH=board.clientHeight;cvs.width=viewW*scale;cvs.height=viewH*scale;
 ct.setTransform(cvs.width/852,0,0,cvs.height/720,0,0)
}
const color=(c,b=10)=>{ct.shadowColor=c;ct.shadowBlur=b;ct.strokeStyle=c;ct.fillStyle=c};
function projectile(t){
 let p=Math.min(1,t.age/.36),x=(t.from+(t.to-t.from)*p)*8.52,y=t.r*240+99;
 ct.save();ct.globalAlpha=Math.min(1,(.57-t.age)*6);color(t.c,9);
 if(t.type===0||t.type===1||t.type===4){
  const num=t.skill?5:3;
  for(let j=0;j<num;j++){
   const px=232+(x-232)*(1-j*.22),py=y+(j-1)*12-Math.sin(p*5+j*.2)*9;
   ct.save();ct.translate(px,py);ct.rotate(.2+j*.19+p*.7);
   if(t.type===0){ct.scale(1,.6);ct.fillStyle='#fff1c7';ct.fillRect(-17,-12,34,24);ct.fillStyle='#6d2b1c';ct.shadowBlur=0;ct.font='18px Georgia';ct.fillText('♠',-7,6)}
   else {ct.beginPath();ct.moveTo(-18,0);ct.quadraticCurveTo(0,-18,20,0);ct.quadraticCurveTo(-2,13,-18,0);ct.fill();ct.strokeStyle='#fff';ct.stroke()}
   ct.restore()
  }
 }else{
  for(let k=0;k<(t.skill?5:3);k++){
   ct.lineWidth=t.skill?4:2;ct.beginPath();
   for(let a=0;a<=60;a++){let l=a/60;
    const py=y+Math.sin(l*9+t.age*6+k*.66)*17+(k-1)*6+(t.type===2?0:Math.sin(l*Math.PI)*19);
    ct.lineTo(215+(x-215)*l,py)}
   ct.stroke()
  }
  ct.font='30px Georgia';ct.fillStyle='#fff5ee';for(let j=0;j<3;j++)ct.fillText(t.type===2?'♪':'✦',242+(x-235)*(.3+j*.31),y+Math.cos(j*5+p*4)*22)
 }
 ct.restore()
}
function draw(){
 ct.clearRect(0,0,852,720);
 const idle=mode==='ready'||mode!=='play'&&G.preview;
 const guests=idle?[{r:0,x:65},{r:0,x:85},{r:1,x:76},{r:2,x:68},{r:2,x:90}]:G.foes;
 for(let r=0;r<3;r++){
  if(G.wall[r]>0){ct.save();color('#73ffde',15);ct.lineWidth=6;ct.globalAlpha=.86;ct.beginPath();ct.ellipse(265,r*240+117,21,99,0,0,Math.PI*2);ct.stroke();ct.globalAlpha=.25;ct.fill();ct.restore()}
  if(idle&&G.cast[r]>=0)projectile({r,type:G.cast[r],from:24,to:r===1?77:64,c:chars[G.cast[r]][6],age:.29})
 }
 for(const o of guests){
  const x=o.x*8.52, k=o.size||1,w=223*k,h=176*k,y=229+240*o.r-h+(idle?0:Math.sin(G.totalTime*12+o.id)*3);
  ct.save();ct.beginPath();ct.rect(0,240*o.r,852,232);ct.clip();
  if(o.fall>0)ct.globalAlpha=Math.max(0,1-o.fall/.26);
  if(o.t==='b'||o.t==='f'||o.t==='h'||o.freeze>0||o.slow>0){
   ct.shadowColor=o.freeze>0?'#fff3ac':o.slow>0?'#7af7f1':o.t==='b'?'#ff2444':o.t==='f'?'#b54aff':'#ffca65';ct.shadowBlur=10
  }
  const sprite=()=>{
   if(idle||!run.naturalWidth){if(runner.naturalWidth)ct.drawImage(runner,x-11,y,w,h);return}
   const step=Math.floor(o.stride||0)%6;
   ct.drawImage(run,step%3*320,Math.floor(step/3)*320,320,320,x-32*k,230-188*k+o.r*240,211*k,204*k)
  };sprite();
  if(o.hit>.05){ct.globalAlpha=.57;ct.globalCompositeOperation='lighter';sprite()}
  ct.restore();
  if(o.hp>0&&o.x<97&&(o.hp<o.hp0||o.t!=='n')){
   const hx=Math.min(761,x);
   ct.save();ct.fillStyle='#280a19dc';ct.fillRect(hx+2,240*o.r+21,85,7);ct.fillStyle=o.t==='b'?'#ff4355':'#f59571';ct.fillRect(hx+2,240*o.r+22,85*o.hp/o.hp0,5);
   if(o.t!=='n'){ct.font='bold 19px Microsoft Yahei';ct.fillStyle=o.t==='f'?'#f5caff':'#ffe3a8';ct.shadowColor='#120617';ct.shadowBlur=4;ct.fillText(eTypes[o.t][3],hx+14,o.r*240+51)}
   ct.restore()
  }
 }
 for(const t of trails)projectile(t);
 for(const p of points){
  ct.save();color(p.color,6);ct.globalAlpha=1-p.age*2;ct.beginPath();ct.arc((p.x+p.dx*p.age)*8.52,(p.r+p.y+p.dy*p.age+p.age*p.age)*240,3.1-p.age*5,0,Math.PI*2);ct.fill();ct.restore()
 }
 for(const l of ink){
  ct.save();ct.globalAlpha=Math.min(1,(.95-l.age)*3);ct.font='bold 30px Microsoft Yahei';ct.textAlign='center';ct.fillStyle=l.tone;ct.lineWidth=5;ct.strokeStyle='#230a18';const x=l.x*8.52,y=l.r*240+91-52*l.age;ct.strokeText(l.txt,x,y);ct.fillText(l.txt,x,y);ct.restore()
 }
}
let last=0,acc=0;
function frame(t){
 let dt=Math.min(.14,(t-last)/1000);last=t;
 if(modal.hidden&&hall.hidden){
 if(tipTime>0&&(tipTime-=dt)<=0)say('',0);
 if(portraitTime>0&&(portraitTime-=dt)<=0&&G.stars<3)$('#pose').classList.remove('active');
 if(mode==='play'||mode==='break'){
  acc+=dt*(mode==='play'?book.speed:1);
  while(acc>=1/60){tick(1/60);acc-=1/60}
  if(!modal.hidden){requestAnimationFrame(frame);return}
  if(t-frameTime>65){frameTime=t;hud()}
 }
 draw()
 }
 requestAnimationFrame(frame)
}
function reset(n=0,manual=false,team){
 stopVoice();cooldowns.clear();mode='ready';focus=-1;guide=0;acc=0;press=null;trails=[];ink=[];points=[];tipTime=0;portraitTime=0;
 let lineup=team||[0,n===0?1:n===1?3:4,2];
 G={n,wave:0,manual,team:lineup.slice(),cast:manual?[-1,-1,-1]:lineup.slice(),up:[0,0,0],cd:[0,.1,.3],hits:[0,0,0],wallet:manual?90:70,lamp:1,life:3,kills:0,combos:0,stars:0,saved:false,preview:true,totalTime:0};
 waves();modal.hidden=true;modal.innerHTML='';
 $('#lead').style.backgroundImage='url('+art(n===1?'lead1':'lead0')+')';$('#pose').classList.remove('active');
 say(manual?'点角色卡，再点空位上阵。开演后自动赚票。':'',manual?6:0);
 markLanes();hud();draw();if(!book.music)music.pause()
}
function begin(){
 if(G.manual&&!G.cast.some(i=>i>=0)){say('请先选择下方角色，点一路上阵');return}
 if(G.manual)waves();mode='play';G.preview=false;bgm();announce('start');if(!G.n)say('点亮一路，照满 3 秒后移灯释放技能',3);
 else if(G.n===1)say(G.cast.includes(3)?['沈绯  ·  那句话，我还想再听一遍。','沈绯  ·  这次我离你近一点。'][progressFor(0).reply[0]]||'沈绯  ·  今晚换我帮你守。':'洛镜  ·  我会复制灯下的招式。',3);
 else say(['洛镜  ·  别闹，我还会紧张呢。','洛镜  ·  我比镜子更早看见你。'][progressFor(1).reply[1]]||'洛镜  ·  再来一场，这次我也上阵。',3);
 tick(1/60);hud()
}
function continueWave(){announce('wave');G.wave++;waves();mode='play';focus=-1;markLanes();hud();say('第 '+(G.wave+1)+' 波  ·  '+(G.wave===2?'守住最后一曲':'当心疾行客'),2)}
function routeLane(r){
 if(focus>=0){deploy(focus,r);return}
 if(mode==='ready'){G.lamp=r;markLanes();begin()}
 else if(mode==='play'){castLight(r)}
 else if(mode==='break'){G.lamp=r;G.lightTime=0;markLanes()}
}
function spend(i){let val=cost(i);if(G.wallet+.001<val){announce('cost');say('还差 '+Math.ceil(val-G.wallet)+' 张票'+(mode==='ready'?'，开演后自动赚票':'，每秒增加 2 张'));return false}G.wallet=Math.max(0,G.wallet-val);return true}
function deploy(k,r){
 const i=G.team[k],a=G.cast.indexOf(i);
 if(a>=0){
  if(a===r){focus=-1;markLanes();hud();return}
  if(mode==='play'){say('波间可以换位，战斗中点卡强化');return}
  for(let arr of [G.cast,G.up,G.cd,G.hits])[arr[r],arr[a]]=[arr[a],arr[r]];
  announce('shift',i);say(names[i]+'已换到'+lanes[r])
 }else{
  if(G.cast[r]>=0){say('这里已有守卫，请点空位');return}
  if(!spend(i))return;
  G.cast[r]=i;cue(0);announce('deploy',i);say(names[i]+'已上阵，'+lanes[r]+'交给她')
 }
 focus=-1;markLanes();hud()
}
function tapCard(k){
 if(!['play','break','ready'].includes(mode))return;
 let i=G.team[k],r=G.cast.indexOf(i);
 if(r<0){
  if(focus===k){focus=-1;say('',0)}
  else if(G.wallet+.001<cost(i)){spend(i);return}
  else{focus=k;say('请点空位，安排'+names[i]+'上场')}
 }else{
  focus=-1;
  if(G.up[r]>=2){announce('max',i);say(names[i]+'已满级  ·  '+chars[i][2]);return}
  if(!spend(i))return;
  G.up[r]++;cue(1);announce('upgrade',i);spark(r,21,chars[i][6],18);say(names[i]+'  ·  '+chars[i][2]+'强化至 '+(G.up[r]+1)+' 级')
 }
 markLanes();hud()
}
function close(){stopVoice();mode=prev;modal.hidden=true;modal.innerHTML='';press=null;bgm();markLanes();hud();draw()}
const btn=(a,label,gold=false)=>'<button class="act '+(gold?'gold':'sub')+'" data-do="'+a+'">'+label+'</button>';
const textBtn=(a,label)=>'<button class="text" data-do="'+a+'">'+label+'</button>';
const cross='<button class="close" data-do="back" aria-label="返回">×</button>';
let returnScene=null;
function panel(kind,html){
 stopVoice();
 if(!modal.hidden&&['lost','win','story'].includes(mode)){prev=mode;returnScene=modal.innerHTML}
 if(modal.hidden){prev=mode;press=null;focus=-1;markLanes()}
 mode=kind;modal.hidden=false;modal.innerHTML='<div class="panel">'+cross+html+'</div>';bgm()
}
function pause(){
 panel('pause','<div class="kicker">今 夜 不 谢 幕</div><h2>'+actNames[G.n]+' · 暂停</h2><div class="rules"><p><strong>追光</strong>点任一路转灯，主角支援这一路。每隔 5 秒可定住新路领头的敌人。</p><p><strong>返场</strong>照满 3 秒再移走，原路守卫放技能。每波首次对敌返场，点亮一颗菱形。</p><p><strong>强化</strong>每秒得 2 张票。点卡强化两次，波间拖动角色卡可换路。首领越线直接落败。</p></div>'+btn('back','继续演出',true)+'<div class="pair pauseControls">'+btn('audio',book.music?'配乐音效 · 开':'配乐音效 · 关')+btn('talk',book.voice?'语音 · 开':'语音 · 关')+btn('info','守卫技能')+'</div><button id="voiceCheck" data-do="listen">试听语音</button><div class="pair">'+btn('again','本夜重来')+btn('select','选择夜场')+'</div><button class="act sub skipRow" data-do="skipNight">跳过本关 <small>演示用 · 不计成绩</small></button>');voiceStatus()
}
function info(){
 panel('info','<div class="kicker">守 卫 手 册</div><h2>'+actNames[G.n]+'</h2><div class="rules">'+G.team.map(i=>'<p><strong>'+names[i]+' · '+chars[i][2]+'</strong>'+chars[i][3]+'</p>').join('')+'<p><strong>追光支援</strong>'+(G.n===1?'洛镜会复制灯下守卫的普通攻击。':'沈绯周期性唱出声浪，击退灯下的敌人。')+'</p></div>'+btn('back','返回战场',true)+btn('pause','暂停与设置'))
}
function pool(){return [0,1,2,...(accessible(0)||G.n?[3]:[]),...(accessible(1)||G.n===2?[4]:[])].filter(i=>i!==(G.n===1?4:3))}
function team(start=true){
 if(mode==='play'){info();return}
 if(start){teamDraft=G.team.slice();slot=0}
 const staged=mode==='team'?prev==='break':mode==='break';
 if(staged&&start)teamDraft=G.cast.slice();
 const list=staged?G.cast.filter(i=>i>=0):pool();
 const id=teamDraft[slot];
 panel('team','<div class="kicker">上 路　·　中 路　·　下 路</div><h2>调整阵容</h2><p>先点一路，再从下方选择守卫。</p><div class="slots">'+teamDraft.map((i,k)=>'<button class="slot '+(slot===k?'picked':'')+'" data-do="slot'+k+'">'+(i<0?'空位':'<img src="'+actor(i)+'" alt="">')+'<span>'+lanes[k]+(i>=0?' · '+names[i]:'')+'</span></button>').join('')+'</div><div class="castList">'+list.map(i=>'<button class="castBox '+(i===4?'alt ':'')+(teamDraft.includes(i)?'active':'')+'" data-do="pick'+i+'"><img src="'+face(i)+'" alt=""><span>'+names[i]+'</span></button>').join('')+'</div><div class="detail">'+(id<0?'选择已部署的守卫来换位':chars[id][2]+' · '+chars[id][3])+'</div>'+btn('lineup',staged?'确认换位':'确认阵容',true)+(staged?'':textBtn('manual','手动部署 · 90 张票开局'))+textBtn('info','查看技能'))
}
function select(){
 const banners=actNames.map((name,n)=>{
  const info=n===2?(accessible(1)?'洛镜加入守卫阵容':'第二夜通关或跳过后开放'):
   demo.active[n]?names[n+3]+' · 演示中':book.won[n]?('已招募'+names[n+3]+'　'+'◆'.repeat(book.stars[n])):n?'洛镜 · 可直接试演':'沈绯 · 首胜加入';
  return '<button class="banner" style="--pic:url('+art(['lead0','lead1','look3'][n])+')" data-do="night'+n+'"><div><b>'+(n<2?'0'+(n+1)+'　':'')+name+'</b><small>'+info+'</small></div></button>'
 }).join('');
 const stories='<div class="pair">'+(accessible(0)?btn('story0','灯光间重温'):'')+(accessible(1)?btn('story1','镜中重温'):'')+'</div>';
 const exitDemo=demo.active.some(Boolean)?'<button class="act sub leaveDemo" data-do="endDemo">结束演示 · 回到第一夜</button>':'';
 panel('select','<div class="kicker">今 夜 不 谢 幕</div><h2>剧院节目单</h2>'+banners+stories+'<button class="hallLink sub" data-do="hall">打开私人放映厅</button>'+exitDemo+btn('back','返回',true))
}
function scene(kind,photo,html,extra=''){
 stopVoice();
 mode=kind;modal.hidden=false;modal.innerHTML='<div class="scene '+kind+'"><div class="painting" style="--art:url('+art(photo)+')"></div>'+extra+'<div class="sceneBody">'+html+'</div></div>';bgm()
}
function lost(){
 $('#lives').innerHTML=hearts();$('#lives')._html='';
 scene('lost',G.n===1?'emotes/large2':'emotes/large0','<div class="kicker">'+actNames[G.n]+'　/　第 '+(G.wave+1)+' 波</div><h2 class="big">灯光熄灭</h2><p>已击退 '+G.kills+' 位白面客。'+(G.wave===2?'首领越线会失去三颗心，集中追光掩护首领所在的一路。':'优先照顾快要越线的敌人。照满三秒再移灯，会触发原路的返场技。')+'</p>'+btn('again','原阵容重试',true)+btn('rearrange','调整阵容')+'<div class="pair">'+textBtn('skipNight','跳过本关')+textBtn('select','选择夜场')+'</div>');endLine(false)
}
function win(){cue(2);
 const n=G.n,first=!book.won[n];
 if(n<2){demo.active[n]=false;saveDemo();book.won[n]=true;book.stars[n]=Math.max(book.stars[n],G.stars);save()}
 const title=n===2?'返场成功':names[n+3]+(first?'加入阵容':'再次谢幕');
 scene('win',n===1?'look3':'look1','<div class="kicker">'+actNames[n]+'　 '+('◆'.repeat(G.stars)+'◇'.repeat(3-G.stars))+'</div><h2 class="big">'+title+'</h2><p>击退 '+G.kills+' 人　·　返场 '+G.combos+' 次　·　剩余 '+G.life+' 颗心</p><p>'+(n===0?'“明天换我守在台下。现在，能为我留一盏灯吗？”':n===1?'“镜子记得今晚所有的光。你想知道我记住了什么吗？”':'“散场了。还想再看一次我们的演出吗？”')+'</p>'+(saved?'':'<small class="tiny">浏览器未开放存储，进度仅在本页有效。</small>')+(n<2?btn('story'+n,n?'走进化妆间':'赴约 · 最后一盏灯',true)+btn('next',n?'试用洛镜 · 自由返场':'带沈绯进入第二夜'):btn('again','再演一场',true))+btn('hall',n===2?'私人放映厅':(first?'新解锁 · ':'回看 · ')+(n===0?'四人影片':'洛镜影片')+'　›')+textBtn('select','选择夜场'));endLine(true)
}
let storyN=0;
function story(n,answer=-1){
 storyN=n;
 const first=n===0;
 const intro=first?(G.saved&&G.n===0?'“扇子刚合上，你就把灯移走了。这次能不能多看我一会儿？”':'“整晚都只看得见你那盏灯。现在，总算看见人了。”'):'“镜子里的我，和站在你面前的我。你猜，谁会先说想你？”';
 const dialog=first?['她把台灯转向你，自己坐到控制台边。','玻璃映出两个人的倒影。她轻声问，你点了点头。']:['她将水晶放进你掌心，把手轻轻覆上来。','她侧过脸去，镜子里的她却还在看你。'];
 const tail=first?['“轮到你了，说一句让我脸红的话。”','“靠近一点……刚才那句喜欢，只有你听得见。”']:['“猜对了。我练过很多次，见到你还是会紧张。”','“镜子只会学我。先想你的人，一直是我。”'];
 if(answer>=0){const log=progressFor(n);log.reply[n]=answer;saveLog(log)}
 const finish=btn('after',n?(accessible(1)?'和洛镜一起返场':'前往第二夜'):'带沈绯进入第二夜',true)+textBtn('repeat','重新选择')+textBtn('select','节目单');
 scene('story',first?'room':'look3','<div class="kicker">'+names[n+3]+'　·　'+(first?'最后一盏灯':'镜中私语')+'</div><p class="speech">'+(answer<0?intro:tail[answer])+'</p>'+(answer<0?(first?'<input type="range" class="storyLight" min="0" max="100" value="65" aria-label="调节灯光"><small class="tiny">滑动推子调光，或直接选择</small>':'')+'<div class="pair">'+btn('choice0',first?'留着灯':'眼前的你',true)+btn('choice1',first?'慢慢调暗':'镜子里的你')+'</div>':'<p>'+dialog[answer]+'</p>'+finish),answer<0?'<button class="back" data-do="after">跳过 ›</button>':'');
 if(answer===1)modal.querySelector('.painting').classList.add('dimmed');
 const bar=$('.storyLight');if(bar){bar.oninput=()=>$('.painting').style.filter='brightness('+(0.36+bar.value/100)+')';bar.onchange=()=>story(0,bar.value<50?1:0)}
}
function dispatch(a){
 if(a==='back'){if(['play','break','ready'].includes(prev))close();else if(returnScene){mode=prev;modal.innerHTML=returnScene;bgm()}else reset(G.n);return}
 if(a.startsWith('slot')){slot=+a.slice(-1);team(false);return}
 if(a.startsWith('pick')){let i=+a.slice(-1),other=teamDraft.indexOf(i);if(other>=0)teamDraft[other]=teamDraft[slot];teamDraft[slot]=i;team(false);return}
 if(a.startsWith('night')){let n=+a.slice(-1);if(n===2&&!accessible(1)){$('[data-do="night2"] small').textContent='请先通过或跳过第二夜';return}reset(n);return}
 if(a.startsWith('story')){story(+a.slice(-1));return}
 if(a.startsWith('choice')){story(storyN,+a.slice(-1));return}
 switch(a){
 case 'skipNight':skipNight();break;
 case 'endDemo':leaveDemo();break;
 case 'hall':showLibrary(chief());break;
 case 'listen':if(!book.voice){book.voice=true;save();pause()}speakLine(chief(),chief()===3?'灯光师，听得见我吗？':'你听，镜子也有声音。',true);break;
 case 'talk':book.voice=!book.voice;save();pause();if(book.voice)speakLine(chief(),'语音已开启。',true);break;
 case 'lineup':
  if(prev==='break'){
   let order=teamDraft.map(i=>G.cast.indexOf(i));for(let key of ['up','hits','cd'])G[key]=order.map(j=>G[key][j]);
   G.cast=teamDraft.slice();close()
  }else if(G.manual){reset(G.n,true,teamDraft)}
  else{
    let old=G.cast.slice();const refund=old.reduce((s,i,r)=>s+(!teamDraft.includes(i)&&G.up[r]?(G.up[r]*chars[i][1]+(G.up[r]===2?25:0)):0),0);
    G.wallet+=refund;G.up=teamDraft.map(i=>G.up[old.indexOf(i)]||0);G.cast=teamDraft.slice();G.team=G.cast.slice();close()
  }
  break;
 case 'manual':reset(G.n,true,teamDraft);break;
 case 'again':reset(G.n,G.manual,G.team);break;
 case 'rearrange':reset(G.n,G.manual,G.team);team();break;
 case 'select':select();break;
 case 'info':info();break;
 case 'pause':pause();break;
 case 'audio':book.music=!book.music;if(!book.music)cues.forEach(c=>c.pause());save();pause();break;
 case 'next':reset(G.n+1);break;
 case 'after':reset(storyN&&accessible(1)?2:1);break;
 case 'repeat':story(storyN);break;
 }
}
$('#skipNight').onclick=skipNight;
$('#go').onclick=()=>{focus=-1;markLanes();mode==='ready'?begin():continueWave()};
$('#speed').onclick=()=>{book.speed=book.speed===1?2:1;save();hud()};
$('#team').onclick=()=>team();$('#chapter').onclick=select;$('#pause').onclick=pause;
modal.onclick=e=>{let action=e.target.closest('[data-do]');if(action)dispatch(action.dataset.do)};
$('#cards').addEventListener('pointerdown',e=>{const c=e.target.closest('.card');if(!c||e.button!==0)return;press={k:+c.dataset.card,x:e.clientX,y:e.clientY};$('#cards').setPointerCapture(e.pointerId)});
$('#cards').addEventListener('pointermove',e=>{if(!press)return;if(Math.abs(e.clientY-press.y)>12&&(mode!=='play'||!G.cast.includes(G.team[press.k]))){focus=press.k;markLanes()}});
$('#cards').addEventListener('pointerup',e=>{if(!press)return;let {k,x,y}=press;press=null;
 let b=board.getBoundingClientRect(),r=Math.floor((e.clientY-b.top)*3/b.height);
 if(r>=0&&r<3&&e.clientX>=b.left&&e.clientX<=b.right)deploy(k,r);
 else if(Math.hypot(e.clientX-x,e.clientY-y)<15)tapCard(k);
 else{focus=-1;markLanes();hud()}
});
$('#cards').addEventListener('pointercancel',()=>{press=null;focus=-1;markLanes()});
$('#cards').onclick=e=>{let c=e.target.closest('.card');if(c&&e.detail===0)tapCard(+c.dataset.card)};
for(let r=0;r<3;r++){
 const row=document.createElement('button');row.className='lane';row.innerHTML='<span class="glow"></span><span class="empty">+</span><img alt="" class="woman"><span class="lamp"></span>';row.onclick=()=>routeLane(r);$('#rows').append(row);
 const bell=document.createElement('i');bell.hidden=true;bell.style.top=(r*100/3+2)+'%';$('#bells').append(bell)
}
function entry(){
 if(!hall.hidden)leaveLibrary(false);
 const hash=location.hash.slice(1);
 if(hash==='demo1'||hash==='demo2'){
  reset(hash==='demo2'?1:0);
  if(hash==='demo2')previewNight(0);
  skipNight();return
 }
 reset(hash==='night2'||hash==='story2'?1:hash==='encore'&&accessible(1)?2:0);
 if(/^films(?:\/[0-4](?:\/(?:solo|interactive))?)?$/.test(hash)){
 const [,who,what]=hash.split('/');showLibrary(who?+who:3,what==='interactive'?1:0)
 }
 if(hash==='team')team();if(hash==='story1'||hash==='story2')story(Number(hash.at(-1))-1);
 if(hash==='select'||hash==='encore'&&!accessible(1))select()
}
window.addEventListener('hashchange',entry);
window.addEventListener('keydown',e=>{
 if(e.repeat)return;if(!hall.hidden){if(e.key==='Escape'){if(liveVid)showLibrary(currentFilm,currentMode);else leaveLibrary()}return}
 if(e.key==='Escape'){if(modal.hidden)pause();else if($('.close'))dispatch('back');return}
 if(!modal.hidden)return;if('123'.includes(e.key))routeLane(+e.key-1);
 if(e.key===' '&&document.activeElement===document.body){e.preventDefault();if(mode==='play')pause();else $('#go').click()}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(mode==='play'||mode==='break'))pause();bgm()});
new ResizeObserver(fit).observe(board);fit();
for(let i=0;i<6;i++)for(const src of [actor(i),i<4?art('look'+i):art('lead'+(i-4))]){let im=new Image();im.src=src}
