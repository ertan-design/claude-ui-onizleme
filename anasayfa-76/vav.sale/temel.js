
'use strict';
(()=>{
const normalize=s=>s.toLocaleLowerCase('tr-TR').normalize('NFKC').trim();
const cards=[...document.querySelectorAll('[data-card]')];
const search=document.querySelector('[data-search]');
const status=document.querySelector('[data-status]');
const filters=[...document.querySelectorAll('[data-filter]')];
let active='Tümü',onlySaved=false;
const saved=new Set();
function update(){
const term=normalize(search?.value||'');let count=0;
for(const card of cards){const selected=saved.has(card.dataset.key);const show=(!onlySaved||selected)&&(active==='Tümü'||card.dataset.category===active)&&normalize(card.textContent||'').includes(term);card.hidden=!show;if(show)count++;}
if(status)status.textContent=`${count} içerik gösteriliyor. ${saved.size} içerik seçili.`;
const empty=document.querySelector('[data-empty]');if(empty)empty.hidden=count!==0;
const picked=document.querySelector('[data-picked]');if(picked)picked.textContent=saved.size?`${saved.size} içerik seçtin. “Seçtiklerim” ile bir arada görebilirsin.`:'Beğendiğin içeriklerde “Seç” düğmesine dokun.';
}
search?.addEventListener('input',update);
for(const filter of filters)filter.addEventListener('click',()=>{active=filter.dataset.filter;for(const f of filters)f.setAttribute('aria-pressed',String(f===filter));update();});
for(const card of cards){const button=card.querySelector('[data-save]');button?.addEventListener('click',()=>{const key=card.dataset.key;if(saved.has(key))saved.delete(key);else saved.add(key);const selected=saved.has(key);button.setAttribute('aria-pressed',String(selected));button.textContent=selected?'Seçildi':'Seç';update();});}
const selection=document.querySelector('[data-selection]');selection?.addEventListener('click',()=>{onlySaved=!onlySaved;selection.setAttribute('aria-pressed',String(onlySaved));update();});
document.querySelector('[data-reset]')?.addEventListener('click',()=>{if(search)search.value='';active='Tümü';onlySaved=false;selection?.setAttribute('aria-pressed','false');for(const f of filters)f.setAttribute('aria-pressed',String(f.dataset.filter==='Tümü'));update();});
update();
})();
