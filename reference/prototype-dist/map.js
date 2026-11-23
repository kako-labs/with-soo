'use strict';
// Every activity, participant note and creator reply below is fictional sample data.
const stories=[
 {id:'chicken',category:'kitchen',title:'Korean-style chicken',x:80,y:116,cover:'assets/chicken.jpg',subtitle:'One recipe. Three little beginnings.',opened:1,events:[
  {day:3,title:'A slightly chaotic first try',note:'The sauce was everywhere. Dinner was still delicious.',image:'assets/chicken.jpg'},
  {day:5,type:'reply',note:'You made it your own. That little bit of courage is my favorite ingredient.'},
  {day:12,title:'A little less sauce. A little more confidence.',note:'Tried a smaller batch and took my time. I actually sat down to enjoy it.',image:'assets/chicken.jpg'},
  {day:23,title:'This time, I made enough for two.',note:'My sister came over. I taught her the recipe I was afraid to try.',image:'assets/chicken.jpg'}]},
 {id:'rice',category:'kitchen',title:'My comfort bowl',x:91,y:365,cover:'assets/rice-1.jpg',subtitle:'Leftovers became a little ritual.',opened:8,events:[
  {day:10,title:'Dinner from what I already had',note:'No perfect ingredients. Just a warm bowl at the end of a long day.',image:'assets/rice-1.jpg'},
  {day:13,type:'reply',note:'Making a little space for yourself counts. I’m happy you pulled up a chair.'},
  {day:19,title:'Found my favorite little variation',note:'Added extra vegetables and an egg. This one feels like mine.',image:'assets/noodles.jpg'}]},
 {id:'walk',category:'outside',title:'A walk with no rush',x:620,y:50,cover:'assets/walk.jpg',subtitle:'Same path. A different way of noticing.',opened:1,events:[
  {day:4,title:'Ten minutes, just for me',note:'I left the headphones at home and noticed the trees on my own street.',image:'assets/walk.jpg'},
  {day:6,type:'reply',note:'You don’t have to go far to give yourself a new beginning.'},
  {day:17,title:'I took the long way home',note:'Same neighborhood. A quieter mind. I want to remember that feeling.',image:'assets/walk.jpg'}]},
 {id:'table',category:'kitchen',title:'A table for myself',x:280,y:37,cover:'assets/table.jpg',subtitle:'An ordinary dinner, made a little special.',opened:15,events:[
  {day:16,title:'I used the nice plate',note:'Usually I save it for company. Tonight, I was the company.',image:'assets/table.jpg'}]},
 {id:'note',category:'self',title:'A note to my future self',x:668,y:365,cover:'assets/meal-1.jpg',subtitle:'A few kind words I wanted to keep.',opened:8,events:[
  {day:11,title:'You can begin before you feel ready.',note:'Wrote one sentence on the back of an envelope. It was enough.',image:null}]},
 {id:'morning',category:'self',title:'A slower morning',x:428,y:460,cover:'assets/meal-2.jpg',subtitle:'Making room before the day gets busy.',opened:22,events:[
  {day:26,title:'Breakfast before my phone',note:'A bowl, a cup of tea, and a few quiet minutes before the world came in.',image:'assets/meal-2.jpg'}]}
];
const categoryMeta={kitchen:{name:'In the kitchen',color:'#b67a31',y:215},outside:{name:'A little outside',color:'#3f8a76',y:440},self:{name:'Time for me',color:'#8761b1',y:550}};
const rows={chicken:110,rice:230,table:330,walk:440,note:550,morning:550};
const captions={chicken:['Korean chicken','Made it my way','Dinner for two'],rice:['A comfort bowl','My own little twist'],walk:['A walk, just for me','The long way home'],table:['A table for myself'],note:['A note to future me'],morning:['A slower morning']};
const q=s=>document.querySelector(s),qa=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let week=4,filter='all',view='map',selected=null,timer=null,lastKeys=new Set();
const cutoff=()=>week*7;
function moments(){return stories.flatMap(s=>{const attempts=s.events.filter(e=>e.type!=='reply');return attempts.map((e,i)=>({key:s.id+'-'+e.day,s,e,index:i,x:205+(e.day-.5)/28*860,y:rows[s.id],caption:captions[s.id][i],reply:s.events.find(r=>r.type==='reply'&&r.day>e.day&&r.day<(attempts[i+1]?.day||99)&&r.day<=cutoff())}));}).filter(m=>m.e.day<=cutoff());}
const match=m=>filter==='all'||m.s.category===filter;
function stop(){clearInterval(timer);timer=null;q('#play span').textContent='Watch it grow';q('#play').setAttribute('aria-pressed','false');}
function render(){
 const all=moments(),shown=all.filter(match),activityCount=new Set(all.map(m=>m.s.id)).size,replies=all.filter(m=>m.reply).length;
 q('#moment-count').textContent=all.length;q('#all-count').textContent=all.length;q('#activity-count').textContent=activityCount;q('#reaction-count').textContent=replies;q('#week').value=week;q('#week-label').textContent='Through Dec '+cutoff();
 q('#reflection-text').innerHTML=`${activityCount} little ${activityCount===1?'beginning':'beginnings'}. ${all.length-activityCount} ${all.length-activityCount===1?'time':'times'} you came back.<br><strong>That’s a story worth keeping.</strong>`;
 let paths='',roots='',tags='';
 for(const [cat,meta]of Object.entries(categoryMeta)){
  const catMoments=all.filter(m=>m.s.category===cat);if(!catMoments.length)continue;
  roots+=`<span class="root-dot" style="left:${170/1120*100}%;top:${meta.y/600*100}%;--node-color:${meta.color};opacity:${filter==='all'||filter===cat?1:.15}"></span>`;
  for(const s of stories.filter(s=>s.category===cat)){
   const thread=all.filter(m=>m.s.id===s.id),first=thread[0];if(!first)continue;
   const dim=filter!=='all'&&filter!==cat?'dim':'';
   paths+=`<path class="line-${cat} origin ${dim}" d="M170 ${meta.y} C225 ${meta.y},${first.x-85} ${first.y},${first.x} ${first.y}"/>`;
   thread.slice(1).forEach((m,i)=>{const prev=thread[i];paths+=`<path class="line-${cat} ${dim} retry-line" data-thread="${s.id}" d="M${prev.x} ${prev.y} C${prev.x+80} ${prev.y},${m.x-80} ${m.y},${m.x} ${m.y}"/>`;});
   if(thread.length>1&&s.id==='chicken'&&(filter==='all'||filter===cat))tags+=`<span class="thread-tag" style="left:${(thread[0].x+thread[1].x)/2/1120*100}%;top:${(first.y-22)/600*100}%"><i>↻</i>Came back to this</span>`;
   if(thread.length>1&&s.id==='walk'&&(filter==='all'||filter===cat))tags+=`<span class="thread-tag outside-tag" style="left:${(thread[0].x+thread[1].x)/2/1120*100}%;top:${(first.y-22)/600*100}%"><i>↻</i>A little more outside</span>`;
  }
 }
 q('#connections').innerHTML=paths;
 q('#map-nodes').innerHTML=roots+tags+all.map(m=>`<button class="moment-node ${match(m)?'':'dim'} ${m.key===selected?'is-active':''} ${lastKeys.has(m.key)?'':'is-new'}" data-moment="${m.key}" style="left:${m.x/1120*100}%;top:${m.y/600*100}%;--node-color:${categoryMeta[m.s.category].color}" title="${esc(m.caption)} · Dec ${m.e.day}" aria-label="December ${m.e.day}: ${esc(m.s.title)}, attempt ${m.index+1}${m.reply?', Soo left a note':''}" aria-pressed="${selected===m.key}"><span class="node-photo">${m.e.image?`<img src="${m.e.image}" alt="">`:'<span class="paper-node"><svg viewBox="0 0 80 70" aria-hidden="true"><rect x="17" y="8" width="48" height="54" rx="3" fill="#fffaf1" transform="rotate(-9 40 35)"/><path d="M26 23h28M25 31h29M24 39h25M23 47h19" stroke="#c7b3cf" stroke-width="2" stroke-linecap="round"/><path d="M54 48c-6-9-13 2-1 8 12-7 5-17 1-8Z" fill="#bb8fae"/></svg></span>'}</span>${m.index>0?`<span class="attempt-number">${m.index+1}</span>`:''}${m.reply?'<span class="soo-pin"><img src="assets/soo-story.jpg" alt="Soo left a sample reply"></span>':''}<span class="node-caption"><strong>${esc(m.caption)}</strong><small>DEC ${m.e.day}${m.index===0?' · FIRST TRY':' · TRY '+(m.index+1)}</small></span></button>`).join('');
 lastKeys=new Set(all.map(m=>m.key));
 q('#map-empty').hidden=shown.length>0;q('#empty').hidden=shown.length>0;
 q('#moments-list').innerHTML=[...shown].sort((a,b)=>b.e.day-a.e.day).map(m=>`<button class="list-moment" data-moment="${m.key}">${m.e.image?`<img src="${m.e.image}" alt="Reference photo for this fictional moment">`:'<span class="list-paper">Dear future me…</span>'}<div><small>DEC ${m.e.day} · ${m.index?'TRY '+(m.index+1):'FIRST TRY'}</small><strong>${esc(m.e.title)}</strong><p>${esc(m.s.title)}${m.reply?' · A note from Soo':''}</p></div></button>`).join('');
 q('#map-view').hidden=view!=='map';q('#list-view').hidden=view!=='list';
 qa('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)));qa('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)));
}
function openMoment(key){
 const m=moments().find(m=>m.key===key);if(!m)return;
 selected=key;if(!match(m))filter='all';render();
 const thread=moments().filter(a=>a.s.id===m.s.id);
 q('#story-detail').innerHTML=`<div class="detail-head"><span>${categoryMeta[m.s.category].name.toUpperCase()} · YOUR MOMENT</span><button class="close" data-close aria-label="Close moment">×</button></div><div class="detail-body"><span class="detail-date">DECEMBER ${m.e.day} · ${m.index?'ATTEMPT '+(m.index+1):'YOUR FIRST TRY'}</span><h2 id="story-title">${esc(m.e.title)}</h2>${m.e.image?`<img class="detail-photo" src="${m.e.image}" alt="Reference photograph for this fictional attempt">`:`<div class="detail-paper">“${esc(m.e.title)}”</div>`}<p class="detail-note">${esc(m.e.note)}</p>${m.reply?`<section class="soo-reply"><div><img src="assets/soo-story.jpg" alt="Soo’s original YouTube portrait"><strong>A little note from Soo</strong></div><blockquote>“${esc(m.reply.note)}”</blockquote><small>DEC ${m.reply.day} · ILLUSTRATIVE REPLY, NOT A REAL MESSAGE</small></section>`:''}<h3 class="thread-heading">THE ${esc(m.s.title.toUpperCase())} STORY</h3>${thread.map(a=>`<button class="thread-step ${a.key===m.key?'is-selected':''}" data-moment="${a.key}" aria-pressed="${a.key===m.key}"><span class="thread-thumb">${a.e.image?`<img src="${a.e.image}" alt="">`:'✎'}<i>${a.index+1}</i></span><span><strong>${esc(a.caption)}</strong><small>Dec ${a.e.day}${a.reply?' · Soo replied':''}</small></span></button>`).join('')}<button class="detail-action" data-retry="${m.s.id}">↻ Give this another try</button><p class="detail-disclosure">A fictional participant story. Reference photos may be reused. Nothing has been uploaded or sent to Soo.</p></div>`;
 const d=q('#story-dialog');if(!d.open)d.showModal();d.scrollTop=0;
}
function openRetry(id){
 const s=stories.find(s=>s.id===id)||stories[0];
 q('#story-detail').innerHTML=`<div class="detail-head"><span>YOUR NEXT LITTLE BEGINNING</span><button class="close" data-close aria-label="Close moment">×</button></div><div class="detail-body"><span class="detail-date">${esc(s.title.toUpperCase())}</span><h2 class="retry-heading" id="story-title">One more dot.<br>A little more you.</h2><p class="detail-note">Your next attempt would join the earlier moments on this same thread. This challenge stays open when Soo posts something new.</p><p class="retry-notice">This is a design preview. No new attempt is saved or uploaded here.</p><a class="detail-action" href="index.html#today">Explore the participation flow</a></div>`;
 const d=q('#story-dialog');if(!d.open)d.showModal();d.scrollTop=0;
}
document.addEventListener('click',e=>{const m=e.target.closest('[data-moment]');if(m){openMoment(m.dataset.moment);return;}const f=e.target.closest('[data-filter]');if(f){filter=f.dataset.filter;render();return;}const v=e.target.closest('[data-view]');if(v){view=v.dataset.view;render();return;}if(e.target.closest('[data-close]')){q('#story-dialog').close();return;}const r=e.target.closest('[data-retry]');if(r)openRetry(r.dataset.retry);});
q('#week').addEventListener('input',e=>{stop();week=Number(e.target.value);render();});
q('#play').addEventListener('click',()=>{if(timer){stop();return;}week=1;lastKeys=new Set();render();q('#play span').textContent='Pause';q('#play').setAttribute('aria-pressed','true');timer=setInterval(()=>{week++;render();if(week>=4)stop();},1400);});
q('#next-try').addEventListener('click',()=>openRetry(selected?.split('-')[0]||'chicken'));
q('#story-dialog').addEventListener('close',()=>{const b=q(`.moment-node[data-moment="${selected}"]`);if(b)b.focus({preventScroll:true});});
q('#story-dialog').addEventListener('click',e=>{if(e.target===e.currentTarget){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.currentTarget.close();}});
render();
if(innerWidth<=700)requestAnimationFrame(()=>{q('#map-window').scrollLeft=90;});
