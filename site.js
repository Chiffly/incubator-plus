const motion=matchMedia('(prefers-reduced-motion: reduce)');
const meter=document.querySelector('.enrollment-meter');
function paintSeats(bar){
 const count=Number(bar.dataset.target)||0;
 clearInterval(bar._fillTimer);
 if(motion.matches){[...bar.children].forEach((el,i)=>el.classList.toggle('is-occupied',i<count));return;}
 let step=0;[...bar.children].forEach(el=>el.classList.remove('is-occupied'));
 bar._fillTimer=setInterval(()=>{if(step<count){bar.children[step]?.classList.add('is-occupied');step++;}else clearInterval(bar._fillTimer);},85);
}
const seatObserver=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{if(isIntersecting&&target.dataset.pending==='true'){target.dataset.pending='false';paintSeats(target);}}),{threshold:.5});
async function configure(){
 let config={occupiedSeats:3,capacity:50,payments:{}};
 try{const response=await fetch('content.json',{cache:'no-store'});if(response.ok)config={...config,...await response.json()};}catch{}
 const actual=Math.max(0,Math.min(50,Number(config.occupiedSeats)||0));
 document.querySelectorAll('[data-seats]').forEach(el=>el.textContent=String(actual));
 document.querySelectorAll('.seat-bar').forEach(bar=>{
  const count=actual;
  bar.setAttribute('aria-valuenow',String(count));
  bar.setAttribute('aria-label',`Занятые места: ${count} из 50`);
  if(bar.children.length!==50){const parts=document.createDocumentFragment();for(let i=0;i<50;i++){const bit=document.createElement('span');bit.setAttribute('aria-hidden','true');parts.append(bit);}bar.replaceChildren(parts);seatObserver.observe(bar);}
  if(bar.dataset.target!==String(count)){bar.dataset.target=String(count);bar.dataset.pending='true';const rect=bar.getBoundingClientRect();if(rect.top<innerHeight&&rect.bottom>0){bar.dataset.pending='false';paintSeats(bar);}}
 });
 document.querySelectorAll('[data-payment]').forEach(el=>{const url=config.payments?.[el.dataset.payment];if(url&&/^https:\/\//.test(url))el.href=url;});
}
configure();
setInterval(()=>{if(!document.hidden)configure();},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)configure();});
const videos=document.querySelectorAll('video[autoplay]');
const videoObserver=new IntersectionObserver(entries=>entries.forEach(({target,isIntersecting})=>{if(isIntersecting&&!motion.matches)target.play().catch(()=>{});else target.pause();}),{threshold:.1});
videos.forEach(video=>videoObserver.observe(video));
motion.addEventListener('change',()=>{videos.forEach(video=>{if(motion.matches)video.pause();});document.querySelectorAll('.seat-bar').forEach(paintSeats);});

const reviews = document.querySelector('#reviews');
const reviewDialog = reviews.querySelector('dialog');
reviews.addEventListener('click', event => {
  const link = event.target.closest('.review-open');
  if (!link || !reviewDialog.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  const img = link.querySelector('img').cloneNode();
  img.loading = 'eager';
  reviewViewer.replaceChildren(img);
  reviewDialog.style.setProperty('--review-width', img.width + 'px');
  setReviewZoom(window.innerWidth < img.width);
  reviewDialog.showModal();
  reviewViewer.scrollTo(0, 0);
});
const reviewViewer = reviewDialog.querySelector('.review-body');
const zoomButton = reviewDialog.querySelector('.review-zoom');
function setReviewZoom(zoomed) {
  reviewViewer.classList.toggle('zoomed', zoomed);
  zoomButton.textContent = zoomed ? 'Уместить целиком' : 'Увеличить';
}
zoomButton.addEventListener('click', () => {
  setReviewZoom(!reviewViewer.classList.contains('zoomed'));
  reviewViewer.scrollTo(0, 0);
});
reviewDialog.querySelector('.review-close').addEventListener('click', () => reviewDialog.close());
reviewDialog.addEventListener('click', event => {
  if (event.target === reviewDialog) reviewDialog.close();
});

const pricing = document.querySelector('.price-period');
const priceChangeAt = Date.parse(pricing.querySelector('time').dateTime) + 1000;
let priceTimer;
function updatePrices() {
  clearTimeout(priceTimer);
  const remaining = priceChangeAt - Date.now();
  if (remaining > 0) {
    priceTimer = setTimeout(updatePrices, Math.min(remaining, 60000));
    return;
  }
  pricing.querySelectorAll('del').forEach(later => {
    later.nextElementSibling.textContent = later.textContent;
    later.remove();
  });
  pricing.querySelector('.price-deadline')?.remove();
}
updatePrices();
window.addEventListener('pageshow', updatePrices);
document.addEventListener('visibilitychange', updatePrices);
