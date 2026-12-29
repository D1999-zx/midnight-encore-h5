'use strict';
const flicks=[["掌心的红心","猜一张牌",["翻红牌","翻黑牌"],["每晚最后一张牌，我都留着。","有人说我手快。","其实是你每次都先看我的眼睛。"],["红的，还是黑的？","猜中了，秘密就归你。"],["哎呀，被你看穿了。","这颗红心，一直是你的。"],["黑牌里藏着一颗星。","下次见面，拿它来换我一个秘密。"]],["月下折扇","扇后的心愿",["请她合扇","一起放灯"],["水面明明没有风。","我一展扇，月亮就碎成了金子。","你看，又慢慢合上了。"],["想知道我为什么总拿扇子遮脸？","还是陪我去河边许愿？"],["好啦，我不躲了。","每次看见你，我就忍不住笑。"],["你扶稳，我来点灯。","一人一个心愿，别说出来。"]],["星光弦上","尾声之后",["在谱上留花","一起等流星"],["这座琴房的屋顶是透明的。","拉到这一小节，就能看见星光。","今晚，终于有人替我听见了。"],["还想多坐一会儿吗？","我带了一朵花，天上还藏了礼物。"],["我把花放在你最喜欢的那一页。","明天，我们从这里开始。"],["快抬头！就在那边。","刚才那个愿望里，有你。"]],["最后一束追光","红山茶的去向",["别在发间","做成胸针"],["谢幕前，我习惯回一次头。","等台口只剩一盏灯。","我就知道，你还在听。"],["有人送了我一朵山茶。","你说，把它留在哪儿好？"],["就戴在这里，好看吗？","明晚你一亮灯，我就回头。"],["要让一朵花一直开着，倒也不难。","这枚胸针，替我戴一天吧。"]],["镜后星河","棱镜的秘密",["抛向夜空","放在掌心"],["镜子能借来一轮月亮。","一块小小的棱镜，能藏下七种光。","还有一束，只有你看得见。"],["给你变个戏法。","想要整片星空，还是一颗星？"],["看，星座连起来了！","那两颗挨得最近的，是我们。"],["摊开手，别动。","这一颗会陪你走夜路。"]]];
const lines=[["乔伊就位！","这副牌更听话了。","看我的五连击！","光给我！","快，拦住它！","来得正好！","牌在我手上。"],["风向正好。","扇骨更稳了。","风墙，起！","照这边。","风墙要破了！","配合得真好。","我来拦住它。"],["我准备好了。","弦已调好。","听这道强音！","跟上节拍。","快到台边了！","合上拍了。","让我试试。"],["把中间交给我。","听得更清楚了吧？","跟着我的声浪！","我看见你了。","快转灯！","接得漂亮。","先听我唱。"],["来，借我一束光。","再多一面镜子。","双重镜像！","看这边。","别让它冲过去！","这次配合满分。","轮到我了。"]];
const mediaURL=s=>window.ENC_MEDIA?.[s]||'assets/'+s;
const emote=(i,m)=>mediaURL('emotes/'+i+'-'+m+'.webp');
const poster=(i,k)=>mediaURL('films/cover'+i+'-'+k+'.webp');
const film=(i,k)=>mediaURL('films/'+i+'-'+k+'.mp4');
const hall=$('#hall'),signal=$('#reaction');
const chief=()=>G.n===1?4:3;
let lastFace=null,faceTimer=0,lastUtterance=null,serial=0,lastSpoken=0,voiceError=false;
const cooldowns=new Map();
const profiles=[[1.12,1.12],[.92,.93],[1.03,1.14],[.96,.86],[1.06,.98]];
const synth=(()=>{try{return window.speechSynthesis}catch{return null}})();
if(!Array.isArray(book.cuts))book.cuts=[0,0,0,0,0];
if(typeof book.voice!=='boolean')book.voice=book.music;
if(typeof book.soundtrack!=='boolean')book.soundtrack=book.music;
function chineseVoices(){
 try{return [...(synth?.getVoices()||[])].filter(v=>/^(zh|cmn)(-|_|$)/i.test(v.lang)&&!/HK|yue/i.test(v.lang)).sort((a,b)=>Number(/xiaoxiao|xiaoyi|yaoyao|tingting|sinji|yating|meijia|婷婷|慧慧|huihui|lili|female|晓晓|晓伊|遥遥/i.test(b.name))-Number(/xiaoxiao|xiaoyi|yaoyao|tingting|sinji|yating|meijia|婷婷|慧慧|huihui|lili|female|晓晓|晓伊|遥遥/i.test(a.name)))}catch{return []}
}
function restoreVolume(){music.volume=mode==='story'?.24:.32}
function stopVoice(){
 ++serial;clearTimeout(faceTimer);lastFace=null;signal.hidden=true;signal.classList.remove('active');
 if(lastUtterance&&synth){try{synth.cancel()}catch{}}
 lastUtterance=null;restoreVolume()
}
function speakLine(i,text,checking=false){
 if(!book.voice||document.hidden)return;
 if(!synth||typeof SpeechSynthesisUtterance==='undefined'){voiceError=true;voiceStatus();return}
 const id=++serial;
 if(lastUtterance)try{synth.cancel()}catch{}
 let u;try{u=new SpeechSynthesisUtterance(text)}catch{voiceError=true;voiceStatus();restoreVolume();return}
 const available=chineseVoices(),female=available.filter(v=>/xiaoxiao|xiaoyi|yaoyao|tingting|yating|meijia|婷婷|慧慧|huihui|lili|female|晓晓|晓伊|遥遥/i.test(v.name));
 let v=female.length?female[i%female.length]:available[0];
 if(v)u.voice=v;u.lang=v?.lang||'zh-CN';u.rate=profiles[i][0];u.pitch=profiles[i][1];u.volume=1;
 lastUtterance=u;lastSpoken=performance.now();music.volume=.075;
 const end=()=>{if(serial===id){lastUtterance=null;restoreVolume();if(checking)voiceStatus()}};
 u.onstart=()=>{if(serial===id){voiceError=false;if(checking)voiceStatus(true)}};
 u.onend=end;u.onerror=ev=>{if(serial===id){end();if(!['canceled','interrupted'].includes(ev.error)){voiceError=true;voiceStatus()}}};
 try{synth.speak(u)}catch{end();voiceError=true;voiceStatus()}
 setTimeout(()=>{if(id===serial&&lastUtterance){try{synth.cancel()}catch{}if(checking)voiceError=true;end()}},Math.max(3900,text.length*450))
}
function voiceStatus(heard=false){
 const box=$('#voiceCheck');if(!box)return;
 box.textContent=!book.voice?'点击开启并试听语音 · 字幕保持开启':!synth?'此浏览器不支持朗读 · 保留表情和字幕':voiceError?'未能播放，请检查设备的普通话朗读设置':heard?'正在试听 · '+names[chief()]:chineseVoices().length?'使用设备中文语音 · 点此试听':'点此试听 · 需设备支持中文朗读'
}
function react(i,m,text,priority=2,key=text,cool=1200){
 const now=performance.now();
 if(i<0||document.hidden||!hall.hidden||(cooldowns.get(key)||0)>now)return;
 if(lastFace&&lastFace.until>now&&priority<lastFace.priority)return;
 if(priority<4&&lastFace&&now-lastFace.start<720&&priority<=lastFace.priority)return;
 const duration=Math.max(1720,Math.min(text.length*178+850,3000));
 cooldowns.set(key,now+cool);lastFace={start:now,priority,until:now+duration*.62};
 if(G.stars<3&&['danger','leak','clear','rescue'].includes(key)){
  const p=$('#pose');
  p.style.backgroundImage='url('+art('emotes/large'+((G.n===1?2:0)+(m===2?0:1)))+')';
  p.classList.add('active');portraitTime=1.75
 }
 signal.hidden=false;signal.style.setProperty('--cue',chars[i][6]);
 signal.classList.remove('active');signal.innerHTML='<img src="'+emote(i,m)+'" alt=""><div><b>'+names[i]+'</b><span>'+text+'</span></div>';
 void signal.offsetWidth;signal.classList.add('active');
 if(now-lastSpoken>1100||priority>=4||!lastUtterance)speakLine(i,text);
 clearTimeout(faceTimer);faceTimer=setTimeout(()=>{signal.hidden=true;signal.classList.remove('active');lastFace=null},duration)
}
function announce(event,i,r){
 const host=chief(),a=G.n===1;
 if(event==='start')return react(host,1,a?'镜子准备好了。':'灯光师，开演吧！',6,'start',0);
 if(event==='deploy')return react(i,1,lines[i][0],3,'deploy'+i);
 if(event==='upgrade')return react(i,1,lines[i][1],3,'upgrade'+i);
 if(event==='shift')return react(i,1,lines[i][6],3,'move'+i);
 if(event==='light')return react(i,0,lines[i][3],1,'light',4100);
 if(event==='full')return react(i,0,lines[i][2],3,'full'+i,3100);
 if(event==='save')return react(i,1,lines[i][5],4,'rescue',4500);
 if(event==='danger')return react(i,2,lanes[r]+'，'+lines[i][4],4,'danger',4200);
 if(event==='hit')return react(host,2,G.life===1?'只剩最后一颗心了！':'漏过去了，快补位！',5,'leak',1500);
 if(event==='break')return react(host,1,a?'这一波，很漂亮。':'守住了，喘口气吧。',5,'clear',0);
 if(event==='boss')return react(host,0,(a||G.n===2?'中路':'下路')+'有首领，集中火力！',5,'boss',0);
 if(event==='wave')return react(host,0,G.wave===1?'最后一波，稳住！':'当心疾行客！',3,'next',0);
 if(event==='cost')return react(host,2,'票还差一点。',2,'cost',4000);
 if(event==='max')return react(i,1,'已经是满级啦。',2,'max',4000);
}
function endLine(win){
 stopVoice();let i=chief(),txt=win?(G.n===2?'谢谢你陪我们返场。':G.n?'这一夜，值得珍藏。':'明晚，换我守在台下。'):'别灰心，我们再来一次。';
 const badge=document.createElement('div');badge.className='endFace';badge.innerHTML='<img src="'+emote(i,win?1:2)+'" alt="">'+txt;$('.scene').append(badge);speakLine(i,txt)
}
function prepVoice(){
 chineseVoices();
 for(let i=0;i<4;i++)new Image().src=art('emotes/large'+i);
 if(synth?.addEventListener)synth.addEventListener('voiceschanged',()=>voiceStatus());
 for(let i=0;i<5;i++)for(let e=0;e<3;e++)new Image().src=emote(i,e)
}
let currentFilm=3,currentMode=0,liveVid=null,loadedK=0,filmTicket=0;
const unlocked=i=>book.won[i===4?1:0];
const seen=(i,k)=>!!(book.cuts[i]&(1<<k));
const filmIcon='<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6 4v16M18 4v16M2 9h4m-4 6h4M18 9h4m-4 6h4"/><path fill="currentColor" stroke="none" d="m10 8 6 4-6 4z"/></svg>';
function teardownFilm(){
 filmTicket++;
 if(liveVid){liveVid.pause();liveVid.removeAttribute('src');liveVid.load();liveVid=null}
}
function showLibrary(i=currentFilm,k=0){
 stopVoice();music.pause();cues.forEach(a=>a.pause());teardownFilm();currentFilm=i;currentMode=k;hall.hidden=false;
 $('#game').classList.add('screening');
 const data=flicks[i],yes=unlocked(i),unlockedN=[0,1,2,3,4].filter(unlocked).length;
 hall.innerHTML='<div class="shelf"><div class="shelfArt" style="--film:url('+poster(i,k)+')"></div><div class="cinemaNav"><button data-film="leave" aria-label="关闭放映厅">‹</button><h2>私 人 放 映 厅</h2><span>'+unlockedN+' / 5</span></div>'+
 '<div class="filmInfo"><span>'+names[i]+'　/　'+(k?'互动短片':'个人短片')+'</span><h2>'+data[k]+'</h2>'+
 '<p>'+(yes?k?'两种结局　·　已收集 '+(+seen(i,2)+ +seen(i,3))+' / 2':'11 秒　·　'+(seen(i,0)?'已看完':'未看完'):(i===4?'守住第二夜「镜中人」后解锁':'守住第一夜「红山茶」后解锁'))+'</p></div>'+
 '<div class="shelfBottom"><div class="viewSwitch">'+['个人短片','互动视频'].map((s,j)=>'<button data-film="tab'+j+'" class="'+(k===j?'active':'')+'">'+s+'</button>').join('')+'</div>'+
 '<div class="filmCast">'+[3,0,1,2,4].map(a=>'<button data-film="cast'+a+'" class="'+(i===a?'active':'')+'"><img src="'+poster(a,1)+'" alt="">'+(unlocked(a)?'':'<i>未解锁</i>')+'<span>'+names[a]+'</span></button>').join('')+'</div>'+
 '<button data-film="'+(yes?'play'+k:'unlock')+'" class="gold act">'+(yes?(k?'▶　进入互动':'▶　播放短片'):'前往第'+(i===4?'二':'一')+'夜解锁　›')+'</button>'+
 '<div class="hint">'+(yes?(k?'剧情停下后，请选择你的回应':'轻触角色头像切换影片'):'已通关的记录保存在当前浏览器中')+'</div></div></div>'
}
function leaveLibrary(clearPath=true){
 teardownFilm();hall.hidden=true;hall.innerHTML='';$('#game').classList.remove('screening');
 if(clearPath&&location.hash.startsWith('#films'))try{history.replaceState(null,'',location.href.split('#')[0])}catch{}
 if(mode!=='ready')bgm()
}
function displayFilm(i,k){
 if(!unlocked(i))return showLibrary(i,Math.min(k,1));
 teardownFilm();currentFilm=i;currentMode=+!!k;loadedK=k;
 const id=filmTicket,d=flicks[i],cap=d[k+3],title=k<2?d[k]:d[2][k-2];
 hall.innerHTML='<div class="cinema"><video id="filmVideo" preload="auto" playsinline webkit-playsinline disablepictureinpicture poster="'+poster(i,+!!k)+'"></video><div class="cinemaNav"><button data-film="shelf" aria-label="回到影片列表">‹</button><span>'+names[i]+'　·　'+title+'</span><button data-film="sound" id="movieSound"></button></div>'+
 '<button data-film="pause" class="resume" hidden>▶　继续播放</button><div class="readout"><p id="videoSub"></p><div class="scrub"><button data-film="pause" aria-label="播放或暂停" id="runFilm">Ⅱ</button><input id="strip" aria-label="影片进度" type="range" min="0" max="1000" value="0"><span id="readTime">0:00</span></div></div><div class="fork" hidden></div></div>';
 const v=liveVid=$('#filmVideo');v.muted=!book.soundtrack;v.volume=.74;
 const soundText=()=>$('#movieSound').textContent=v.muted?'静音':'有声';soundText();
 const running=$('#runFilm'),progress=$('#strip'),over=$('.resume'),choice=$('.fork'),read=$('.readout'),sub=$('#videoSub');
 const check=()=>liveVid===v&&id===filmTicket;
 let failure=false;
 function update(){if(!check())return;let t=v.currentTime||0;const idx=k===0?(t<3.35?0:t<6.93?1:2):+(t>(k===1?2.35:2.94));sub.textContent=cap[idx];if(v.duration>0)progress.value=1000*t/v.duration;
 $('#readTime').textContent='0:'+String(Math.floor(t)).padStart(2,'0')}
 function stopped(){if(check()&&!v.ended&&!failure){over.hidden=false;running.textContent='▶'}}
 function error(){if(!check())return;failure=true;read.hidden=true;over.hidden=false;over.textContent='视频未能加载 · 重试';over.dataset.film='retry'}
 function play(){if(!check())return;v.play().catch(e=>{if(!check())return;if(e.name==='NotAllowedError'){over.textContent='▶　点击播放';stopped()}else if(e.name!=='AbortError')error()})}
 v.onloadedmetadata=update;v.ontimeupdate=update;v.onplaying=()=>{if(check()){over.hidden=true;running.textContent='Ⅱ'}};v.onpause=stopped;v.onerror=error;
 progress.oninput=()=>{if(isFinite(v.duration))v.currentTime=v.duration*progress.value/1000;update()};
 v.onended=()=>{
  if(!check())return;book.cuts[i]|=1<<k;save();over.hidden=true;read.hidden=true;choice.hidden=false;
  const action=(label,a,primary=false)=>'<button data-film="'+a+'" class="act '+(primary?'gold':'sub')+'">'+label+'</button>';
  choice.innerHTML=(k===1?'<p>'+cap[1]+'</p><div class="pair">'+d[2].map((s,j)=>action(s+(seen(i,j+2)?' ✓':''),'play'+(j+2),!j)).join('')+'</div>':
   '<p>'+(k===0?'个人短片 · 已看完':'结局已收藏　'+(+seen(i,2)+ +seen(i,3))+' / 2')+'</p>'+action(k===0?'进入互动 · '+d[1]:'试试另一个结局','play'+(k===0?1:5-k),true))+
   '<div class="pair">'+action(k>1?'重新选择':'再看一次','play'+(k>1?1:k))+action('回放映厅','shelf')+'</div>';
 };
 v.onclick=()=>{if(choice.hidden&&check()){if(v.paused)play();else v.pause()}};
 $('#movieSound').onclick=()=>{v.muted=!v.muted;book.soundtrack=!v.muted;save();soundText()};
 v.src=film(i,k);v.load();update();play()
}
hall.addEventListener('click',e=>{
 const b=e.target.closest('[data-film]');if(!b)return;const a=b.dataset.film;
 if(a==='leave')leaveLibrary();
 else if(a==='unlock'){leaveLibrary();reset(currentFilm===4?1:0)}
 else if(a.startsWith('cast'))showLibrary(+a.slice(-1),currentMode);
 else if(a.startsWith('tab'))showLibrary(currentFilm,+a.slice(-1));
 else if(a==='shelf')showLibrary(currentFilm,currentMode);
 else if(a.startsWith('play'))displayFilm(currentFilm,+a.slice(-1));
 else if(a==='pause')liveVid?.click();else if(a==='retry')displayFilm(currentFilm,loadedK)
});
$('#reel').innerHTML=filmIcon+'放映厅';$('#reel').onclick=()=>showLibrary(chief());
document.addEventListener('visibilitychange',()=>{if(document.hidden){liveVid?.pause();stopVoice()}});
prepVoice();
