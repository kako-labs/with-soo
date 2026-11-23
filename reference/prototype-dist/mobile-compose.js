'use strict';
let composeStep=1,composeBusy=false,composeReady=false;
const composeCameraIcon=()=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6 9.5 3h5L16 6h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Z"/><circle cx="12" cy="12.5" r="4"/></svg>';
const composeActive=()=>!!$('#moment-form.mobile-moment-form');
function composeOpen(){
 const c=challenges[currentChallenge],path=currentChallenge==='comfort'?(window.withSooExperience?.getPath?.()||{id:'soo',name:'Cook along with Soo'}):{id:'soo',name:'Your own pace'};
 const prior=state.submissions.filter(s=>s.challenge===currentChallenge),available=state.circle&&!state.submissions.some(s=>s.request);
 composeStep=selectedMedia?Math.max(1,Math.min(3,composeStep)):1;
 openModal('Your little moment',`<form id="moment-form" class="mobile-moment-form"><ol class="compose-progress" aria-label="Share a moment"><li data-compose-indicator="1">Photo</li><li data-compose-indicator="2">Your story</li><li data-compose-indicator="3">Sharing</li></ol><div class="compose-context">${escapeText(c.short)}<span>${escapeText(path.name)}</span></div><input type="hidden" id="moment-path" value="${path.id}"><section class="compose-panel" data-compose-panel="1"><h3>Keep this little moment.</h3><p>A quick photo is a lovely place to start.</p><div class="compose-photo" id="upload-zone"><span class="compose-camera-icon">${composeCameraIcon()}</span><strong>Your version belongs here.</strong><small>A photo or a short clip · Up to 30 MB</small></div><input class="compose-file-input" type="file" id="moment-camera" accept="image/jpeg,image/png,image/webp" capture="environment" aria-label="Take a photo with the back camera"><input class="compose-file-input" type="file" id="moment-file" accept="image/jpeg,image/png,image/webp,video/mp4,video/quicktime,video/webm" aria-label="Choose a photo or video from your library"><div class="compose-media-buttons"><button type="button" class="take-photo" data-compose="camera">${composeCameraIcon()}<span>Take a photo<small>Or take another one</small></span></button><button type="button" data-compose="library">${icon('upload')}<span>Photo library<small>Photos & short clips</small></span></button></div><div class="compose-photo-tools"><button type="button" class="text-button" data-compose="remove" hidden>Remove photo</button><button type="button" class="text-button" data-action="sample-photo">Use a sample photo</button></div><p id="selected-file" class="compose-filename" aria-live="polite"></p><p class="compose-device-help" id="capture-status" aria-live="polite">Camera not available? You can choose from your photo library.</p></section><section class="compose-panel" data-compose-panel="2" hidden><div class="compose-mini-review"></div><h3>A little story to keep.</h3><p>A sentence is enough. You can leave the note blank.</p><label class="form-label" for="moment-title">Name this moment</label><input class="form-field" id="moment-title" maxlength="70" value="${escapeText(draft.title||c.short)}" enterkeyhint="next"><label class="form-label" for="moment-note">What surprised you? <span>(optional)</span></label><textarea class="form-field" id="moment-note" maxlength="500" placeholder="The part I want to remember…">${escapeText(draft.note)}</textarea><label class="form-label" for="moment-parent">Where does it belong?</label><select class="form-field" id="moment-parent"><option value="">A new little beginning</option>${prior.map(s=>`<option value="${s.id}" ${draft.parentId===s.id?'selected':''}>Another try after: ${escapeText(s.title)}</option>`).join('')}</select><small class="compose-help">${prior.length?'Your earlier attempt stays connected.':'After your first attempt, you can connect another try here.'}</small></section><section class="compose-panel" data-compose-panel="3" hidden><div class="compose-mini-review"></div><h3>Your moment. Your choice.</h3><p>Choose who sees this little part of your day.</p><label class="privacy-row"><input type="radio" name="privacy" value="private" ${draft.privacy!=='community'?'checked':''}>${icon('lock')}<span><strong>Just me and Soo</strong><small>Your own little corner</small></span></label><label class="privacy-row"><input type="radio" name="privacy" value="community" ${draft.privacy==='community'?'checked':''}>${icon('people')}<span><strong>Share with our table</strong><small>Let others see your version in the app</small></span></label><label class="consent-row"><input type="checkbox" id="youtube-consent" ${draft.youtube?'checked':''}><span>Soo may feature this in a YouTube review.<small>Optional. Separate from sharing in the app.</small></span></label><label class="consent-row"><input type="checkbox" id="request-reaction" ${available?'':'disabled'} ${available&&draft.request?'checked':''}><span>${state.circle?(available?'Include my personal-reaction request in this preview.':'My sample personal-reaction request is already used.'):'A personal reaction is a Circle benefit.'}${state.circle?'':' <button type="button" class="text-button" data-action="join-from-submit">Explore Circle</button>'}</span></label><div class="compose-preview-note">${icon('lock')}This preview saves on this device. Nothing is uploaded or sent to Soo.</div></section><p class="form-error compose-error" id="form-error" role="alert"></p></form>`,`<button class="btn btn-secondary" data-compose="back">Back</button><button class="btn btn-primary" data-compose="next">Use this photo</button><button class="btn btn-primary" data-compose="save" hidden>${icon('heart')}Save my moment</button>`,'mobile-compose');
 $('#moment-camera').addEventListener('change',chooseMedia);$('#moment-file').addEventListener('change',chooseMedia);
 for(const input of [$('#moment-camera'),$('#moment-file')])input.addEventListener('cancel',()=>{if($('#capture-status'))$('#capture-status').textContent=selectedMedia?'No new photo chosen. Your earlier photo and words are still here.':'No photo chosen. Try again, or choose from your library.';});
 $('#moment-form').addEventListener('input',captureDraft);$('#moment-form').addEventListener('change',captureDraft);
 $('#moment-form').addEventListener('submit',e=>{e.preventDefault();composeAdvance();});
 composeReady=false;if(selectedMedia)composePreview();composeRenderStep();
}
function composeRenderStep(){
 if(!composeActive())return;
 $$('[data-compose-panel]').forEach(s=>{s.hidden=Number(s.dataset.composePanel)!==composeStep;});
 $$('[data-compose-indicator]').forEach(s=>{const active=Number(s.dataset.composeIndicator)===composeStep;s.classList.toggle('active',active);if(active)s.setAttribute('aria-current','step');else s.removeAttribute('aria-current');});
 const back=$('[data-compose="back"]'),next=$('[data-compose="next"]'),save=$('[data-compose="save"]');
 back.textContent=composeStep===1?'Not now':'Back';next.hidden=composeStep===3;save.hidden=composeStep!==3;next.textContent=composeStep===1?'Use this photo':'Choose sharing';next.disabled=composeStep===1&&!composeReady;save.disabled=!composeReady||composeBusy;
 const note=$('#moment-note'),title=$('#moment-title');
 $$('.compose-mini-review').forEach(el=>{el.innerHTML=selectedMedia?`${selectedMedia.type.startsWith('video')?'<span class="compose-video-chip">'+icon('play')+'</span>':'<img alt="Your chosen photo">'}<span><strong>${escapeText(title.value||'Your little moment')}</strong><small>${escapeText(note.value||'A little moment, worth keeping.')}</small></span>`:'';const img=$('img',el);if(img)img.src=selectedMedia.url;});
 modal.scrollTop=0;
}
function composeAdvance(){
 if(!composeActive()||composeBusy)return;
 if(composeStep===1&&!composeReady){$('#form-error').textContent='Take a photo or choose one from your library first.';return;}
 if(composeStep===2&&!$('#moment-title').value.trim()){$('#form-error').textContent='Give your moment a little name.';$('#moment-title').focus();return;}
 captureDraft();$('#form-error').textContent='';composeStep=Math.min(3,composeStep+1);composeRenderStep();
}
function composePreview(){
 const zone=$('#upload-zone');if(!zone||!selectedMedia)return;
 const selected=selectedMedia;composeReady=false;zone.classList.add('has-photo');zone.classList.remove('media-error');
 $$('.upload-preview',zone).forEach(el=>el.remove());
 const media=document.createElement(selected.type.startsWith('video')?'video':'img');media.className='upload-preview';
 if(media.tagName==='VIDEO'){media.controls=true;media.playsInline=true;media.muted=true;composeReady=true;}else{media.alt='Your selected photo';media.onload=()=>{if(selectedMedia!==selected)return;composeReady=true;$('#form-error').textContent='';composeRenderStep();};}
 media.onerror=()=>{if(selectedMedia!==selected)return;composeReady=false;zone.classList.add('media-error');$('#form-error').textContent='This photo could not be opened. Choose a JPG, PNG or WebP photo, or try taking another one.';composeRenderStep();};
 media.src=selected.url;zone.prepend(media);$('strong',zone).textContent='Your little moment is ready.';
 $('#selected-file').textContent=selected.sample?'Sample photo · just exploring':(selected.source==='camera'?'Camera photo ready':selected.type.startsWith('video')?'Video selected · only its details remain after reload':'Photo selected');
 $('[data-compose="remove"]').hidden=false;$('#capture-status').textContent='Keep it, choose a different one, or take another photo.';composeRenderStep();
}
async function composePrepareImage(file){
 const url=URL.createObjectURL(file);
 try{const image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(Error('Photo could not be opened'));img.src=url;});
  const ratio=Math.min(1,1280/Math.max(image.naturalWidth,image.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(image.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(image.naturalHeight*ratio));const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);return canvas.toDataURL('image/jpeg',.78);
 }finally{URL.revokeObjectURL(url);}
}
function composeSyncRoute(){
 $('.mobile-join')?.remove();if(route()!=='today')return;
 document.body.insertAdjacentHTML('beforeend',`<div class="mobile-join"><span>YOUR COMFORT BOWL<small>A little moment, your own way.</small></span><button class="btn btn-primary" data-action="challenge" data-id="comfort">${composeCameraIcon()}Make my version</button></div>`);
}
window.withSooMobile={open:composeOpen,isActive:composeActive,showPreview:composePreview,prepareImage:composePrepareImage,isSaving:()=>composeBusy,syncRoute:composeSyncRoute};
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-compose]');if(!b||!composeActive())return;e.preventDefault();
 if(composeBusy)return;
 switch(b.dataset.compose){
 case 'camera':$('#moment-camera').value='';$('#moment-camera').click();break;
 case 'library':$('#moment-file').value='';$('#moment-file').click();break;
 case 'remove':captureDraft();if(selectedMedia?.url?.startsWith('blob:'))URL.revokeObjectURL(selectedMedia.url);selectedMedia=null;composeReady=false;composeStep=1;$('#moment-file').value='';$('#moment-camera').value='';$('.upload-preview')?.remove();$('#upload-zone').classList.remove('has-photo','media-error');$('#upload-zone strong').textContent='Your version belongs here.';$('#selected-file').textContent='';$('#form-error').textContent='';b.hidden=true;composeRenderStep();break;
 case 'next':composeAdvance();break;
 case 'back':captureDraft();if(composeStep===1)closeModal();else{composeStep--;$('#form-error').textContent='';composeRenderStep();}break;
 case 'save':{
  if(!composeReady){composeStep=1;composeRenderStep();return;}
  if(!$('#moment-title').value.trim()){composeStep=2;composeRenderStep();$('#moment-title').focus();return;}
  composeBusy=true;b.disabled=true;b.setAttribute('aria-busy','true');b.textContent='Saving your moment…';$('[data-compose="back"]').disabled=true;
  try{await saveMoment();}catch{$('#form-error')&&($('#form-error').textContent='This photo could not be saved. Your draft is still here. Try a different photo.');}
  finally{composeBusy=false;if(b.isConnected){b.disabled=false;b.removeAttribute('aria-busy');b.innerHTML=icon('heart')+'Save my moment';$('[data-compose="back"]').disabled=false;}}
  break;
 }
 }
});
modal.addEventListener('cancel',e=>{if(composeBusy)e.preventDefault();});
composeSyncRoute();
