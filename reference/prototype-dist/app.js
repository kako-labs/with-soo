'use strict';
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const icon = (name, cls = '') => `<svg class="icon ${cls}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const flower = () => '<svg aria-hidden="true"><use href="#i-flower"/></svg>';
const escapeText = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const KEY = 'with-soo-preview-v1';
const defaults = () => ({ circle: false, likes: [], saved: [], vote: '', submissions: [], journal: '' });
let state;
try { state = { ...defaults(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { state = defaults(); }
function persist() { try { localStorage.setItem(KEY, JSON.stringify(state));return true; } catch { toast('Your browser could not save this preview. You can still explore.');return false; } }
let activeFilter = 'all';
let selectedMedia = null;
let draft = {title:'',note:'',privacy:'private',youtube:false,request:false};
let currentChallenge = 'comfort';
let lastFocus = null;
let toastTimer;
const modal = $('#modal');
const modalContent = $('#modal-content');

const challenges = {
 comfort:{id:'comfort',title:'A little comfort. Made together.',short:'Your kind of comfort bowl',category:'In the kitchen',image:'assets/soo-cooking.jpg',cover:'assets/rice-1.jpg',time:'20 minutes',description:'Today, Soo is making kimchi fried rice. Make a bowl your way, pull up a chair, and share a little of your day.',tiny:'Make one little bowl',tinyText:'Use what you have. A simple rice bowl is a lovely start.',full:'Cook along with Soo',fullText:'Try kimchi fried rice and give it your own finishing touch.',ingredients:['Cooked rice','Kimchi or your favorite vegetables','A little cooking oil','Soy sauce, to taste','Sesame seeds, optional','Your favorite topping'],steps:['Get your ingredients ready. Leftover cooked rice works nicely.','Cook your chopped vegetables or kimchi in a little oil, then add the rice.','Season to your taste, add your finishing touch, and tell us how it went.']},
 walk:{id:'walk',title:'A little fresh air. Just for you.',short:'A walk with no rush',category:'Move a little',image:'assets/walk.jpg',cover:'assets/walk.jpg',time:'Your own pace',description:'Step outside, leave the rush behind, and notice one small thing that makes you smile. Your version is enough.',tiny:'A moment by the door',tinyText:'Step outside or pause by a window. Notice something new.',full:'Take a little walk',fullText:'Choose a comfortable route and share one thing you noticed.',ingredients:['A comfortable place','A little time for yourself','Something you notice'],steps:['Choose a place and a pace that feel right for you.','Notice a sound, a color, or something you usually walk past.','Share a photo or a few words about your little moment.']},
 note:{id:'note',title:'A little kindness. Starting with you.',short:'A note to your future self',category:'A moment for you',image:'assets/table.jpg',cover:'assets/table.jpg',time:'5 minutes',description:'Take a quiet moment to write something kind to yourself. It does not need to be profound. It just needs to be yours.',tiny:'One kind sentence',tinyText:'Write one thing you want your future self to remember.',full:'A little letter',fullText:'Tell your future self what you are proud of, and what comes next.',ingredients:['Paper or your favorite notes app','A quiet little moment'],steps:['Think of one small thing you did for yourself recently.','Write to yourself as you would to someone you care about.','Keep it private, or share a small part of it with the table.']}
};

const posts = [
 {id:'maya',name:'Maya',initial:'M',color:'pink',image:'assets/rice-2.jpg',title:'My first try. The kitchen survived!',kind:'first',label:'My first try',duration:'0:28',likes:18,place:'Brooklyn, NY',note:'I kept putting this off because I thought it had to look perfect. It didn’t. I made dinner for myself, and that was the best part.'},
 {id:'denise',name:'Denise',initial:'D',color:'sage',image:'assets/rice-1.jpg',title:'A little extra crunch. A lot of love.',kind:'own',label:'Made it mine',duration:'0:34',likes:24,place:'Austin, TX',note:'Used the vegetables already in my fridge and added a little more crunch. My version of a comfort bowl.'},
 {id:'claire',name:'Claire',initial:'C',color:'lilac',image:'assets/noodles.jpg',title:'Different noodles, same little joy.',kind:'own',label:'Made it mine',duration:'0:21',likes:12,place:'Portland, OR',note:'No rice in the cupboard, so I made a noodle bowl. The point was to make a little time for myself. This counted.'},
 {id:'anna',name:'Anna',initial:'A',color:'olive',image:'assets/meal-2.jpg',title:'Tried again. This time, just for me.',kind:'again',label:'Tried again',duration:'0:42',likes:31,place:'Seattle, WA',note:'My first attempt was a little chaotic. I came back, made something simpler, and actually sat down to enjoy it.'},
 {id:'sarah',name:'Sarah',initial:'S',color:'pink',image:'assets/meal-1.jpg',title:'One bowl, and a very happy afternoon.',kind:'first',label:'My first try',duration:'0:19',likes:9,place:'San Diego, CA',note:'A quiet lunch instead of eating over the kitchen sink. A tiny change I want to keep.'},
 {id:'june',name:'June',initial:'J',color:'sage',image:'assets/rice-2.jpg',title:'Made a little extra for someone I love.',kind:'again',label:'Tried again',duration:'0:31',likes:16,place:'Chicago, IL',note:'I tried again and made an extra bowl. Sharing it made the whole thing feel a little more special.'}
];

function toast(message) {
 const el = $('#toast');
 el.textContent = message;
 el.className = 'toast show';
 clearTimeout(toastTimer);
 toastTimer = setTimeout(() => el.classList.remove('show'), 4200);
}
function route() { const value = location.hash.replace('#',''); return ['today','together','moments','circle','studio'].includes(value) ? value : 'today'; }
function navigate(value) { if (route() === value) render(); else location.hash = value; }
function heading(title, description, eyebrow = 'A GOOD DAY TO BEGIN', date = false) {
 return `<div class="page-heading"><div><div class="eyebrow">${eyebrow}</div><h1>${title}</h1><p>${description}</p></div>${date ? `<div class="date-pill">${icon('calendar')}Fri, Nov 20</div>` : ''}</div>`;
}
function filterTabs() {
 return `<div class="tabs" role="group" aria-label="Filter shared moments">${[['all','All moments'],['first','First tries'],['own','Made it mine'],['again','Tried again']].map(([value,label])=>`<button class="tab ${activeFilter===value?'active':''}" data-filter="${value}" aria-pressed="${activeFilter===value}">${label}</button>`).join('')}</div>`;
}
function postCard(post) {
 const liked = state.likes.includes(post.id);
 return `<article class="moment-card card"><div class="moment-visual" role="button" tabindex="0" data-action="post" data-id="${post.id}" aria-label="Open ${escapeText(post.name)}’s sample moment"><img src="${post.image}" alt="${escapeText(post.title)}" loading="lazy"><span class="moment-badge">${icon(post.kind==='again'?'heart':post.kind==='first'?'sun':'leaf')}${post.label}</span><span class="moment-duration">${post.duration}</span><span class="play-dot">${icon('play')}</span></div><div class="moment-body"><div class="moment-author"><span class="avatar ${post.color}">${post.initial}</span><strong>${post.name}</strong><span>Today</span></div><p class="moment-title">${escapeText(post.title)}</p><div class="moment-actions"><button class="like-button ${liked?'liked':''}" data-action="like" data-id="${post.id}" aria-label="${liked?'Unlike':'Like'} ${post.name}’s moment" aria-pressed="${liked}">${icon('heart')}<span>${post.likes+(liked?1:0)}</span></button><span class="moment-kind">${post.label}</span></div></div></article>`;
}
function visiblePosts(limit) { return posts.filter(p => activeFilter === 'all' || p.kind === activeFilter).slice(0,limit).map(postCard).join('') || '<div class="empty-state">No moments here yet. You could be the first.</div>'; }
function reactionCard() {
 return `<section class="reaction-card card"><div class="eyebrow">A LITTLE CLOSER<span class="sample-label">PREVIEW</span></div><h2>Your little moment.<br><em>Seen by Soo.</em></h2><div class="reaction-art"><img class="reaction-portrait" src="assets/soo-story.jpg" alt="Soo, pictured outdoors"><span class="reaction-heart">${icon('heart')}</span><img class="reaction-mini" src="assets/rice-2.jpg" alt="A community comfort bowl"></div><p>Make something your own.<br>Hear something back from her.</p><button class="btn" data-action="reaction">${icon('play')}Open a personal reaction</button></section>`;
}
function voteCard() {
 return `<section class="vote-card card"><div class="eyebrow">A VOICE IN WHAT’S NEXT</div><h3>What should we<br>try together next?</h3><p>A little fresh air, or a little time for you?<br>Help Soo choose our next moment.</p>${[['walk','assets/walk.jpg','A walk with no rush'],['note','assets/table.jpg','A note to my future self']].map(([id,image,title])=>`<button class="vote-option ${state.vote===id?'selected':''}" data-action="vote" data-id="${id}" aria-pressed="${state.vote===id}"><img src="${image}" alt=""><strong>${title}</strong><span class="vote-ring"></span></button>`).join('')}<div class="vote-note">${icon(state.circle?'check':'circle')}${state.vote?'Your choice is saved in this preview':state.circle?'Your Circle, your say':'A little perk of Soo’s Circle'}</div></section>`;
}
function nextCards() { return `<section class="up-next"><div class="section-heading"><h2>A little more to look forward to</h2><span class="sample-label">COMING UP</span></div><div class="next-grid">${['walk','note'].map(id=>{const c=challenges[id];return `<button class="next-card" data-action="challenge" data-id="${id}"><img src="${c.cover}" alt=""><div><small>${c.category}</small><strong>${c.short}</strong></div>${icon('bookmark')}</button>`;}).join('')}</div></section>`; }
function renderToday() {
 if(window.withSooExperience)return window.withSooExperience.today();
 return heading('Today, <em>together.</em>','Hello, Olivia. Let’s make a little room for something good.','A GOOD DAY TO BEGIN',true)+`<div class="home-grid"><div class="main-column"><section class="hero card"><div class="hero-copy"><div class="hero-tag">${icon('sun')}TODAY WITH SOO</div><h2>A little comfort.<br><em>Made together.</em></h2><p>Soo’s making kimchi fried rice.<br>Pull up a chair. Make it your own.</p><div class="hero-meta"><span>${icon('clock')}20 minutes</span><span>${icon('leaf')}Your own way</span></div><button class="btn btn-primary" data-action="challenge" data-id="comfort">${icon('plus')}Try today’s challenge</button></div><div class="hero-photo"><img src="assets/soo-cooking.jpg" alt="Soo sharing kimchi fried rice at her table"><button class="hero-play" data-action="watch" aria-label="Watch Soo’s original YouTube video">${icon('play')}</button><div class="photo-caption"><span class="soo-avatar avatar"></span><div><strong>A moment with Soo</strong><small>Her original kitchen story</small></div><span class="duration">20:56</span></div></div></section><div class="journey-strip" aria-label="How it works"><div class="journey-step"><span class="step-icon done">${icon('check')}</span><div><strong>Soo does it</strong><small>A little of her day</small></div></div><span class="journey-line"></span><div class="journey-step"><span class="step-icon">${icon('camera')}</span><div><strong>You make it yours</strong><small>Your version belongs</small></div></div><span class="journey-line"></span><div class="journey-step"><span class="step-icon">${icon('heart')}</span><div><strong>A moment back</strong><small>A little closer to Soo</small></div></div></div><section class="home-moments"><div class="section-heading"><div><h2>Different kitchens. Same little joy.</h2><p>A first try, a happy accident, a version all your own.</p></div><button class="text-button" data-action="navigate" data-page="together">See all moments</button></div>${filterTabs()}<div class="moment-grid" id="feed-grid">${visiblePosts(3)}</div></section>${nextCards()}</div><aside class="right-column">${reactionCard()}${voteCard()}<div class="small-invite">${icon('message')}<div><strong>There’s a seat for you.</strong><p>First tries and little imperfections<br>are very welcome here.</p></div></div></aside></div>`;
}
function renderTogether() {
 return heading('Our little <em>moments.</em>','Different days, different kitchens. One thing we’re trying together.','SAME LITTLE THING, YOUR OWN WAY')+`<section class="wide-community"><div class="filter-line">${filterTabs()}<span class="quiet-note">${icon('people')}Illustrative community</span></div><div class="moment-grid" id="feed-grid">${visiblePosts(20)}</div></section>`;
}
function submissionEntry(s) {
 const c=challenges[s.challenge]||challenges.comfort;
 return `<article class="story-entry card"><img src="${s.image||c.cover}" alt="Your saved challenge moment"><div class="story-entry-content"><small>${escapeText(c.category)} · Your preview</small><h3>${escapeText(s.title)}</h3><span class="status ${s.request?'lavender':''}">${icon(s.request?'clock':'check')}${s.request?'Reaction requested · demo':'A little moment, saved'}</span><p>${s.privacy==='private'?'Only you and Soo': 'Shared with the table'}${s.youtube?' · Video-review permission included':''}</p><button class="text-button" data-action="submission" data-id="${s.id}">Open my moment</button></div></article>`;
}
function renderSavedMoments() {
 return heading('This little story <em>is yours.</em>','The things you tried. The courage it took. The little moments you kept.','YOUR OWN PACE, YOUR OWN STORY')+`<div class="story-layout"><section><div class="story-intro card">${icon('leaf')}<div><h2>Showing up looks different every day.</h2><p>No streak to protect. Just a place to begin, and begin again.</p></div></div><div class="story-timeline">${state.submissions.map(submissionEntry).join('')}<article class="story-entry card"><img src="assets/rice-2.jpg" alt="A sample comfort bowl"><div class="story-entry-content"><small>A sample of your story</small><h3>My first comfort bowl</h3><span class="status lavender">${icon('heart')}Personal reaction preview</span><p>A little glimpse of what it feels like to hear back.</p><button class="btn btn-soft" data-action="reaction">${icon('play')}Open my reaction</button></div></article><article class="story-entry card"><img src="assets/walk.jpg" alt="A green woodland path"><div class="story-entry-content"><small>A new little beginning</small><h3>There’s no rush to catch up.</h3><p>Today’s challenge will be here when you are ready.</p><button class="text-button" data-action="challenge" data-id="comfort">Find my next little thing</button></div></article></div></section><aside><div class="journal-note card"><div class="eyebrow">A NOTE TO YOURSELF</div><h3>“What did you make<br>a little room for today?”</h3><p>A sentence is enough. This little note stays in your own corner.</p><button class="btn btn-secondary" data-action="journal">${icon('book')}${state.journal?'Read my note':'Leave myself a note'}</button></div></aside></div>`;
}
function renderMoments(){return window.withSooExperience?.myStory?window.withSooExperience.myStory():renderSavedMoments();}
function renderCircle() {
 return heading('A little closer, <em>in the Circle.</em>','Do more than follow along. Have a little part in what happens next.','SOO’S CIRCLE')+`<section class="circle-hero"><div><div class="eyebrow">A LITTLE CONNECTION GOES A LONG WAY</div><h2>You bring your moment.<br><em>Soo brings a little love.</em></h2><p>A personal reaction to your attempt, a voice in the next challenge, and a seat at our monthly table.</p><button class="btn" data-action="membership">${icon('circle')}${state.circle?'Your Circle preview is active':'Explore Soo’s Circle'}</button><p class="small-print">Membership concept · Explore without a payment</p></div><div class="circle-image"><img src="assets/soo-story.jpg" alt="Soo outdoors"><img class="second-image" src="assets/rice-2.jpg" alt="A colorful homemade rice bowl"></div></section><div class="circle-perks"><article class="perk card">${icon('heart')}<h3>A reaction, just for you.</h3><p>Share one of your attempts and see what Soo notices. Your little effort, personally seen.</p></article><article class="perk card">${icon('people')}<h3>Your say in what’s next.</h3><p>Choose between the things we could try together. Bring an idea of your own to the table.</p></article><article class="perk card">${icon('message')}<h3>Our monthly table.</h3><p>Real attempts, happy accidents, and a little conversation. Come with a question. Leave with company.</p></article></div><div class="member-banner"><span>${icon('calendar')}A little preview of our monthly table</span><button class="btn btn-secondary" data-action="table">Take a look</button></div>`;
}
function render() {
 const current=route();
 $('#main').innerHTML=`<div class="view-in">${({today:renderToday,together:renderTogether,moments:renderMoments,circle:renderCircle,studio:()=>window.withSooExperience?.renderStudio()||''}[current])()}</div>`;
 if(current==='moments'&&$('#main .story-layout')&&window.withSooExperience)$('#main .page-heading').insertAdjacentHTML('afterend',window.withSooExperience.momentsExtra());
 if(current==='moments'&&$('#main .story-timeline'))window.withSooExperience?.decorateMoments();
 $$('[data-nav]').forEach(el=>{el.classList.toggle('active',el.dataset.nav===current);if(el.dataset.nav===current)el.setAttribute('aria-current','page');else el.removeAttribute('aria-current');});
 $('#breadcrumb').textContent=({today:'Your everyday, a little closer.',together:'A shared thing. A thousand different ways.',moments:'Small things, worth keeping.',circle:'A seat a little closer to the table.',studio:'Creator preview · fictional stories, local actions only.'})[current];
 $('#story-badge').textContent=state.submissions.length+1;
 $('#profile-plan').textContent=state.circle?'Soo’s Circle · preview':'Your little corner';
 document.title=({today:'Today with Soo',together:'Our little moments',moments:'My story',circle:'Soo’s Circle',studio:'Creator preview'})[current]+' — with soo';
 window.withSooMobile?.syncRoute();
}

function openModal(title,body,footer='',cls='') {
 lastFocus=document.activeElement;
 modal.className=cls;
 modalContent.innerHTML=`<div class="dialog-head"><h2 id="modal-title">${title}</h2><button class="icon-button" data-action="close" aria-label="Close dialog">${icon('close')}</button></div><div class="dialog-body">${body}</div>${footer?`<div class="dialog-footer">${footer}</div>`:''}`;
 if(!modal.open)modal.showModal();
 modal.scrollTop=0;
}
function closeModal() { if(window.withSooMobile?.isSaving())return;modal.close();modalContent.innerHTML='';if(lastFocus?.isConnected)lastFocus.focus(); }
modal.addEventListener('click',e=>{if(e.target===modal){const rect=modal.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)closeModal();}});
modal.addEventListener('cancel',e=>{if(window.withSooMobile?.isSaving()){e.preventDefault();return;}modalContent.innerHTML='';});

function openChallenge(id='comfort') {
 if(id==='comfort'&&window.withSooExperience)return window.withSooExperience.guide(id);
 currentChallenge=id;
 const c=challenges[id]||challenges.comfort;
 openModal('A little thing to try',`<div class="detail-layout"><img class="detail-image" src="${c.image}" alt="${escapeText(c.short)}"><div><div class="dialog-eyebrow">${c.category}</div><h3>${c.title.replace(/\. /,'.<br><em>')}</em></h3><p>${c.description}</p><div class="meta-chips"><span class="meta-chip">${icon('clock')}${c.time}</span><span class="meta-chip">${icon('leaf')}Room to make it yours</span></div></div></div><h4 class="detail-subtitle">What feels right for you?</h4><div class="choice-grid"><label class="choice"><input type="radio" name="challenge-level" value="little" checked><strong>${c.tiny}</strong><span>${c.tinyText}</span></label><label class="choice"><input type="radio" name="challenge-level" value="full"><strong>${c.full}</strong><span>${c.fullText}</span></label></div><h4 class="detail-subtitle">A little preparation</h4><div class="checklist">${c.ingredients.map((text,i)=>`<label><input type="checkbox" name="ingredient-${i}"><span>${text}</span></label>`).join('')}</div><h4 class="detail-subtitle">Keep it simple</h4><ol class="recipe-steps">${c.steps.map(text=>`<li>${text}</li>`).join('')}</ol><div class="muted-box">Your version belongs here. A happy accident, a smaller start, or a second try are all welcome.${id==='comfort'?' This is an illustrative cooking guide; you can watch Soo’s original story from the home screen.':''}</div>`,`<button class="btn btn-secondary" data-action="save" data-id="${id}" aria-pressed="${state.saved.includes(id)}">${icon('bookmark')}<span>${state.saved.includes(id)?'Saved for later':'Save for later'}</span></button><button class="btn btn-primary" data-action="participate">${icon('camera')}Share my attempt</button>`);
}
function captureDraft() {
 if(!$('#moment-title'))return;
 draft={title:$('#moment-title').value,note:$('#moment-note').value,privacy:$('input[name="privacy"]:checked')?.value||'private',youtube:$('#youtube-consent').checked,request:$('#request-reaction')?.checked||false,path:$('#moment-path')?.value||draft.path||'soo',parentId:$('#moment-parent')?.value??draft.parentId??''};
}
function openSubmit() {
 if(window.withSooMobile)return window.withSooMobile.open();
 const c=challenges[currentChallenge];
 const hasRequest=state.submissions.some(s=>s.request);
 const requestAvailable=state.circle&&!hasRequest;
 openModal('Make it your moment',`<form id="moment-form"><div class="dialog-eyebrow">${c.short}</div><p class="field-help" style="margin-bottom:17px">A little clip or photo. A version that is completely you.</p><label class="upload-zone" id="upload-zone">${icon('upload')}<strong>Choose your little moment</strong><small>A photo or video · Up to 30 MB</small><input type="file" id="moment-file" accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm" aria-label="Choose a photo or video for your moment"></label><p class="file-selected" id="selected-file" aria-live="polite"></p><button class="text-button" type="button" data-action="sample-photo">Just exploring? Use a sample photo</button><label class="form-label" for="moment-title">Give your moment a little name</label><input class="form-field" id="moment-title" maxlength="70" placeholder="My first comfort bowl" value="${escapeText(draft.title)}"><label class="form-label" for="moment-note">What’s the little story behind it? <span style="font-weight:400;color:#a18daa">(optional)</span></label><textarea class="form-field" id="moment-note" maxlength="500" placeholder="The part that surprised me was…">${escapeText(draft.note)}</textarea><label class="form-label">Who gets to see this moment?</label><label class="privacy-row"><input type="radio" name="privacy" value="private" ${draft.privacy==='private'?'checked':''}>${icon('lock')}<span><strong>Just me and Soo</strong><small>Your own little corner</small></span></label><label class="privacy-row"><input type="radio" name="privacy" value="community" ${draft.privacy==='community'?'checked':''}>${icon('people')}<span><strong>Share with our table</strong><small>Let others see your own take</small></span></label><label class="consent-row"><input type="checkbox" id="youtube-consent" ${draft.youtube?'checked':''}><span>Soo may feature this moment in a YouTube review. This is optional and separate from sharing in the app.</span></label><label class="consent-row"><input type="checkbox" id="request-reaction" ${requestAvailable?'':'disabled'} ${requestAvailable&&draft.request?'checked':''}><span>${state.circle?(hasRequest?'Your sample personal-reaction request is already used.':'Use my personal-reaction request in this preview.'):'A personal reaction is a Circle benefit.'} ${!state.circle?'<button type="button" class="text-button" data-action="join-from-submit">Explore Circle</button>':''}</span></label><p class="form-error" id="form-error" role="alert"></p></form>`,`<span>${icon('lock')}Preview only. Nothing is sent to Soo.</span><button class="btn btn-primary" data-action="submit-moment">${icon('heart')}Save my moment</button>`);
 if(selectedMedia)showMediaPreview();
 $('#moment-file').addEventListener('change',chooseMedia);
 window.withSooExperience?.enhanceSubmit();
}
function chooseMedia(e) {
 const file=e.target.files?.[0];if(!file)return;
 const valid=/^(image\/(jpeg|png|webp)|video\/(mp4|quicktime|webm))$/.test(file.type);
 if(!valid){$('#form-error').textContent='Please choose a JPG, PNG, WebP, MP4, MOV, or WebM file.';return;}
 if(file.size>30*1024*1024){$('#form-error').textContent='Please choose a smaller moment: 30 MB or less.';return;}
 if(selectedMedia?.url?.startsWith('blob:'))URL.revokeObjectURL(selectedMedia.url);
 selectedMedia={name:file.name,type:file.type,url:URL.createObjectURL(file),file,source:e.target.id==='moment-camera'?'camera':'library'};
 $('#form-error').textContent='';showMediaPreview();
}
function showMediaPreview() {
 if(window.withSooMobile?.isActive())return window.withSooMobile.showPreview();
 const zone=$('#upload-zone');if(!zone||!selectedMedia)return;
 $$('.upload-preview',zone).forEach(el=>el.remove());
 const media=document.createElement(selectedMedia.type.startsWith('video')?'video':'img');
 media.src=selectedMedia.url;media.className='upload-preview';
 if(media.tagName==='VIDEO'){media.controls=true;media.muted=true;media.playsInline=true;}else media.alt='Your selected moment';
 zone.prepend(media);
 $('strong',zone).textContent='Your little moment is ready';
 $('#selected-file').textContent=selectedMedia.name;
}
async function saveMoment() {
 captureDraft();
 if(!selectedMedia){$('#form-error').textContent='Choose a photo or video first, or use the sample photo to explore.';$('#upload-zone').scrollIntoView({block:'center',behavior:'smooth'});return;}
 if(!draft.title.trim()){$('#form-error').textContent='Give your moment a little name before saving.';$('#moment-title').focus();return;}
 let image='';
 if(selectedMedia.sample)image=selectedMedia.url;
 else if(selectedMedia.type.startsWith('image')){if(window.withSooMobile)image=await window.withSooMobile.prepareImage(selectedMedia.file);else if(selectedMedia.file.size<1500000)image=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>resolve('');reader.readAsDataURL(selectedMedia.file);});}
 const submission={id:'moment-'+Date.now(),challenge:currentChallenge,title:draft.title.trim(),note:draft.note.trim(),privacy:draft.privacy,youtube:draft.youtube,request:state.circle&&draft.request&&!state.submissions.some(s=>s.request),image,filename:selectedMedia.name,path:draft.path||'soo',parentId:draft.parentId||''};
 state.submissions.unshift(submission);if(!persist()){state.submissions.shift();$('#form-error').textContent='This device could not save the preview. Your photo and words are still here; no moment was saved.';return;}
 const request=submission.request;
 openModal('A little moment, kept.',`<div class="success-state"><div class="success-flower">${flower()}</div><h3>You made a little room<br>for yourself.</h3><p>Your moment is saved in this browser’s preview. ${request?'Your sample reaction request is included. ':''}Nothing has been uploaded or sent to Soo.</p><div class="meta-chips" style="justify-content:center"><span class="meta-chip">${icon(draft.privacy==='private'?'lock':'people')}${draft.privacy==='private'?'Just me and Soo':'Shared with the table'}</span>${draft.youtube?'<span class="meta-chip">Video-review permission selected</span>':''}</div></div>`,`<button class="text-button" data-action="close">Stay a little longer</button><button class="btn btn-primary" data-action="my-story">${icon('book')}See my story</button>`);
 draft={title:'',note:'',privacy:'private',youtube:false,request:false};
 if(selectedMedia?.url?.startsWith('blob:'))URL.revokeObjectURL(selectedMedia.url);
 selectedMedia=null;
 render();
}
function openReaction() {
 if(window.withSooExperience)return window.withSooExperience.progress();
 openModal('A little moment back',`<div class="dialog-eyebrow">WHAT A PERSONAL REACTION COULD FEEL LIKE</div><div class="reaction-player"><div class="reaction-media"><img src="assets/soo-story.jpg" alt="Soo’s original YouTube portrait"><span class="sample-label">ILLUSTRATIVE REPLY</span><div class="reaction-context"><img src="assets/rice-2.jpg" alt="A sample comfort bowl"><span>In response to<strong>Your first comfort bowl</strong></span></div></div><div><p class="reaction-note">“You made room for yourself today. I love that you tried it your own way. That little smile at the end? That’s my favorite part.”</p><div class="reaction-signature"><span class="soo-avatar"></span>A sample of a personal note</div><div class="muted-box">This is a written concept preview, not a real message or recording from Soo. In the proposed app, she would review your attempt and record her own reaction.</div></div></div>`,`<button class="btn btn-secondary" data-action="reaction-retry">${icon('camera')}Try it again</button><button class="btn btn-primary" data-action="${state.circle?'close':'membership'}">${icon(state.circle?'heart':'circle')}${state.circle?'Keep this little feeling':'Explore personal reactions'}</button>`);
}
function openPost(id) {
 const p=posts.find(post=>post.id===id);if(!p)return;
 openModal(`${p.name}’s little moment`,`<div class="detail-layout"><img class="detail-image" style="height:280px" src="${p.image}" alt="${escapeText(p.title)}"><div><div class="dialog-eyebrow">${p.label} · SAMPLE STORY</div><h3 style="font-size:27px">${p.title}</h3><p>${p.note}</p><div class="moment-author"><span class="avatar ${p.color}">${p.initial}</span><strong>${p.name}</strong><span>${p.place}</span></div><div class="muted-box">An illustrative community moment. The story and food photograph are sample content for this concept.</div></div></div>`,`<button class="btn btn-secondary" data-action="like" data-id="${p.id}">${icon('heart')}<span>${state.likes.includes(p.id)?'A little love, sent':'Send a little love'}</span></button><button class="btn btn-primary" data-action="challenge" data-id="comfort">Try my own version</button>`);
}
function openMembership(fromSubmit=false) {
 if(fromSubmit)captureDraft();
 openModal('There’s a little more in the Circle',`<div class="dialog-eyebrow">SOO’S CIRCLE</div><h3 class="membership-title">Your moment matters.<br>Let her see it, too.</h3><p>Bring a little of your life into the things you already love watching.</p><div class="member-includes"><div>${icon('heart')}<section><strong>A personal reaction to your attempt</strong><p>One request is included in this preview, with a clear place to follow its progress.</p></section></div><div>${icon('people')}<section><strong>A voice in the next challenge</strong><p>Vote for what we try next and bring an idea of your own.</p></section></div><div>${icon('message')}<section><strong>A seat at our monthly table</strong><p>A conversation around our attempts, with questions and a replay.</p></section></div></div><div class="membership-banner"><strong>Explore the experience</strong><span>Preview access · No payment</span></div><p class="field-help">The membership price, response allowance, delivery time, and live-event schedule are still being explored. Activating this preview does not create a real subscription.</p>`,`<button class="text-button" data-action="${fromSubmit?'back-submit':'close'}">${fromSubmit?'Back to my moment':'Maybe a little later'}</button><button class="btn btn-primary" data-action="activate-circle" data-return="${fromSubmit?'submit':''}">${icon('circle')}${state.circle?'Continue in Circle preview':'Try Circle in this preview'}</button>`);
}
function openTable() {
 openModal('A seat at the monthly table',`<div class="dialog-eyebrow">SOO’S CIRCLE · EVENT CONCEPT</div><h3 class="membership-title">Good food.<br>A little real conversation.</h3><img class="detail-image" style="height:190px;object-position:center 60%" src="assets/table.jpg" alt="A table ready for preparing a meal"><p>Bring your happy accidents, questions, and little wins. This is a preview of a monthly conversation with Soo, built around the things we tried together.</p><div class="muted-box">Illustrative event: Sunday, November 29, 1:00 PM Eastern. This is a sample schedule, not an announced appearance.</div><label class="form-label" for="table-question">What would you bring to the conversation?</label><textarea id="table-question" class="form-field" placeholder="A little question, a little story…" maxlength="500"></textarea>`,`<button class="btn btn-secondary" data-action="calendar">${icon('calendar')}Save sample event</button><button class="btn btn-primary" data-action="table-question">${icon('message')}Keep my question</button>`);
}
function openSearch() {
 openModal('Find your next little thing',`<label for="search-query" class="form-label">What are you in the mood for?</label><input type="search" id="search-query" class="form-field" placeholder="Try kitchen, walk, or a little kindness…" autocomplete="off"><div class="search-results" id="search-results"></div>`);
 function results(){const q=$('#search-query').value.toLowerCase().trim();const choices=Object.values(challenges).filter(c=>[c.title,c.short,c.category,c.description,c.tiny,c.full].join(" ").toLowerCase().includes(q));$('#search-results').innerHTML=choices.map(c=>`<button class="search-result" data-action="challenge" data-id="${c.id}"><img src="${c.cover}" alt=""><div><strong>${c.short}</strong><span>${c.category} · ${c.time}</span></div></button>`).join('')||'<p class="field-help">Nothing here just yet. Try “kitchen”, “walk”, or “kindness”.</p>';}
 results();$('#search-query').addEventListener('input',results);$('#search-query').focus();
}
function openSubmission(id) {
 const s=state.submissions.find(item=>item.id===id);if(!s)return;
 const c=challenges[s.challenge];
 openModal('Your own little moment',`<div class="dialog-eyebrow">${escapeText(c.short)}</div><h3 class="membership-title">${escapeText(s.title)}</h3>${s.image?`<img class="detail-image" style="height:240px" src="${s.image}" alt="Your saved moment">`:''}<p>${escapeText(s.note||'A little thing you made time for. That counts.')}</p><div class="meta-chips"><span class="meta-chip">${icon(s.privacy==='private'?'lock':'people')}${s.privacy==='private'?'Just me and Soo':'Shared with the table'}</span>${s.request?'<span class="meta-chip">Personal reaction requested · demo</span>':''}</div><div class="muted-box">Saved locally in this preview. No media was uploaded or sent to Soo.</div>`,`<button class="text-button" data-action="close">Keep looking back</button><button class="btn btn-primary" data-action="challenge" data-id="${s.challenge}">${icon('camera')}Try again, my way</button>`);
}
function openJournal() {
 openModal('A little note to yourself',`<div class="dialog-eyebrow">JUST YOUR OWN CORNER</div><h3 class="membership-title">What did you make<br>room for today?</h3><label class="form-label" for="journal-text">Something small is enough.</label><textarea id="journal-text" class="form-field" style="min-height:180px" maxlength="2000" placeholder="Today, I made a little room for…">${escapeText(state.journal)}</textarea><p class="field-help">This note stays in your browser. It is not shared with Soo or the community.</p>`,`<button class="text-button" data-action="close">Come back later</button><button class="btn btn-primary" data-action="save-journal">${icon('book')}Keep this little note</button>`);
}
function toggleLike(id,button) {
 const index=state.likes.indexOf(id);
 if(index>=0)state.likes.splice(index,1);else state.likes.push(id);
 persist();
 const p=posts.find(post=>post.id===id);
 $$(`[data-action="like"][data-id="${id}"]`).forEach(el=>{el.classList.toggle('liked',state.likes.includes(id));el.setAttribute('aria-pressed',String(state.likes.includes(id)));const span=$('span',el);if(span)span.textContent=el.classList.contains('like-button')?String(p.likes+(state.likes.includes(id)?1:0)):(state.likes.includes(id)?'A little love, sent':'Send a little love');});
 if(state.likes.includes(id))toast('A little love, sent.');
}
function downloadCalendar(){const content='BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:with-soo-concept-table-preview\r\nDTSTART:20261129T180000Z\r\nDTEND:20261129T184500Z\r\nSUMMARY:with soo - sample monthly table (concept only)\r\nDESCRIPTION:An illustrative event from an independent prototype. No real appearance is scheduled.\r\nEND:VEVENT\r\nEND:VCALENDAR';const url=URL.createObjectURL(new Blob([content],{type:'text/calendar;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='with-soo-sample-table.ics';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast('Sample calendar event downloaded.');}

document.addEventListener('click',async e=>{
 const filter=e.target.closest('[data-filter]');
 if(filter){activeFilter=filter.dataset.filter;render();return;}
 const button=e.target.closest('[data-action]');if(!button)return;
 const {action,id}=button.dataset;
 switch(action){
  case 'close':closeModal();break;
  case 'navigate':navigate(button.dataset.page);window.scrollTo({top:0,behavior:'smooth'});break;
  case 'challenge':openChallenge(id);break;
  case 'watch':openModal('A real moment from Soo',`<iframe class="video-embed" src="https://www.youtube-nocookie.com/embed/pIykyhR2Jgs?rel=0" title="LOVE SOO’s original kimchi fried rice story" allow="accelerometer; encrypted-media; picture-in-picture" allowfullscreen></iframe><p class="legal-source">Soo’s original YouTube video: “I’m older than him… and I worry about this…”. This independent concept links to her published story; it is not a new challenge announcement. <a href="https://www.youtube.com/watch?v=pIykyhR2Jgs" target="_blank" rel="noopener noreferrer">Open the original on YouTube</a></p>`);break;
  case 'participate':openSubmit();break;
  case 'sample-photo':captureDraft();selectedMedia={name:'A sample comfort bowl.jpg',type:'image/jpeg',url:challenges[currentChallenge].cover,sample:true};showMediaPreview();$('#form-error').textContent='';break;
  case 'submit-moment':await saveMoment();break;
  case 'my-story':closeModal();navigate('moments');window.scrollTo({top:0,behavior:'smooth'});break;
  case 'reaction':openReaction();break;
  case 'reaction-retry':currentChallenge='comfort';openSubmit();break;
  case 'like':toggleLike(id,button);break;
  case 'post':openPost(id);break;
  case 'save':{const saved=state.saved.includes(id);state.saved=saved?state.saved.filter(x=>x!==id):[...state.saved,id];persist();button.setAttribute('aria-pressed',String(!saved));$('span',button).textContent=saved?'Save for later':'Saved for later';toast(saved?'Removed from your saved little things.':'A little thing, saved for later.');break;}
  case 'membership':openMembership();break;
  case 'join-from-submit':openMembership(true);break;
  case 'back-submit':openSubmit();break;
  case 'activate-circle':state.circle=true;persist();if(button.dataset.return==='submit')openSubmit();else{closeModal();render();toast('Circle preview is active. No payment or subscription was created.');}break;
  case 'vote':if(!state.circle)openMembership();else{state.vote=id;persist();render();toast('Your little say is saved in this preview.');}break;
  case 'table':if(state.circle)openTable();else openMembership();break;
  case 'table-question':{const value=$('#table-question').value.trim();if(!value){$('#table-question').focus();toast('Add a little question first.');break;}state.tableQuestion=value;persist();closeModal();toast('Your question is kept in this preview. Nothing was sent.');break;}
  case 'calendar':downloadCalendar();break;
  case 'search':openSearch();break;
  case 'submission':openSubmission(id);break;
  case 'journal':openJournal();break;
  case 'save-journal':state.journal=$('#journal-text').value.trim();persist();closeModal();toast('A little note, kept just for you.');break;
  case 'notifications':openModal('A little something for you',`<div class="dialog-eyebrow">SAMPLE ACTIVITY</div><button class="notice-item" data-action="reaction"><span>${icon('heart')}</span><section><strong>What would a personal reaction feel like?</strong><p>Open an illustrative note to your first comfort bowl.</p></section></button><button class="notice-item" data-action="challenge" data-id="comfort"><span>${icon('sun')}</span><section><strong>There’s a little comfort on the table.</strong><p>Try today’s challenge, whenever you are ready.</p></section></button><button class="notice-item" data-action="membership"><span>${icon('people')}</span><section><strong>Your voice, a little closer.</strong><p>Explore how the Circle could choose what happens next.</p></section></button>`);break;
  case 'settings':openModal('Your little preview',`<div class="dialog-eyebrow">OLIVIA’S CORNER</div><h3 class="membership-title">Make yourself at home.</h3><p>You’re exploring an independent concept. Your saved moments, likes, votes, and notes stay in this browser.</p><div class="settings-options"><button class="btn btn-secondary" data-action="membership">${icon('circle')}${state.circle?'Circle preview active':'Try Circle preview'}</button><button class="btn btn-soft" data-action="reset">Reset sample experience</button></div><div class="muted-box">No real account, payment, media upload, or creator message is connected.</div>`);break;
  case 'reset':state=defaults();selectedMedia=null;draft={title:'',note:'',privacy:'private',youtube:false,request:false};activeFilter='all';persist();closeModal();navigate('today');toast('A fresh little beginning. Preview reset.');break;
  case 'about':openModal('A little about this concept',`<h3 class="membership-title">A little more together.</h3><p>An interactive HTML concept for doing everyday things with LOVE SOO, sharing your own attempt, and receiving a personal reaction.</p><p>The community, membership allowances, event schedule, and personal replies are illustrative. Original Soo photographs link back to her published YouTube videos. Community images are reference photography, not actual fan submissions.</p><p>Uploads, journal entries, votes, and preview membership changes remain in this browser. No payment is taken and nothing is sent to a creator.</p><p class="legal-source">Original videos: <a href="https://www.youtube.com/watch?v=pIykyhR2Jgs" target="_blank" rel="noopener noreferrer">Kitchen story</a> · <a href="https://www.youtube.com/watch?v=uSPjNhQhY2w" target="_blank" rel="noopener noreferrer">Starting a new chapter</a>. Food photography: Unsplash. Independent hackathon concept, not an official launch.</p>`);break;
 }
});
document.addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){e.preventDefault();openSearch();}if((e.key==='Enter'||e.key===' ')&&e.target.matches('.moment-visual')){e.preventDefault();openPost(e.target.dataset.id);}});
window.addEventListener('hashchange',()=>{if(route()==='moments')window.withSooExperience?.resetStoryView();render();window.scrollTo(0,0);});
render();
