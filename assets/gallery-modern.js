const CONFIG = window.GALLERY_CONFIG || {};
let images = [];
try {
  if (Array.isArray(window.galeriaActual)) images = window.galeriaActual.slice();
  else if (typeof galeriaActual !== "undefined" && Array.isArray(galeriaActual)) images = galeriaActual.slice();
} catch (_) {}
const galleryKey = decodeURIComponent(location.pathname.split("/").pop() || "").replace(/\.html$/, "");
try {
  const saved = JSON.parse(localStorage.getItem("igc-site-edits") || "{}");
  if (Array.isArray(saved.galleries?.[galleryKey])) images = saved.galleries[galleryKey].slice();
} catch (_) {}
const gallery = document.getElementById('galleryGrid');
const modal = document.getElementById('lightbox');
const mainImg = document.getElementById('lbImage');
const lbVideo = document.createElement('video');
lbVideo.className = 'lb-image lb-video';
lbVideo.controls = true;
lbVideo.playsInline = true;
lbVideo.hidden = true;
mainImg.parentElement.append(lbVideo);
const counter = document.getElementById('lbCounter');
const thumbs = document.getElementById('lbThumbs');
const caption = document.getElementById('lbCaption');
let current = 0, scale = 1, startX=0, startY=0, panX=0, panY=0;

function galleryTitle(){return document.querySelector('main .hero h1')?.textContent||CONFIG.title||'IG-C';}
function fileLabel(src){
  const f=decodeURIComponent(src.split('/').pop()||'').replace(/\.[^.]+$/,'');
  return f.replace(/[-_]+/g,' ').replace(/\b\d+\b/g,'').trim();
}
function render(filter='all'){
  gallery.innerHTML='';
  images.forEach((src,i)=>{
    const card=document.createElement('article'); card.className='media-card'; card.dataset.index=i;
    const button=document.createElement('button'); button.className='media-open'; button.type='button';
    const video=isVideo(src);
    button.setAttribute('aria-label',`Abrir ${video?'vídeo':'fotografía'} ${i+1}`);
    const media=document.createElement(video?'video':'img');
    media.loading='lazy';
    if(video){media.muted=true;media.loop=true;media.autoplay=true;media.playsInline=true;media.preload='metadata';}
    else media.alt=`${galleryTitle()} — ${i+1}`;
    Promise.resolve(window.IGCContent?.resolveMedia(src) || src).then(resolved=>{media.src=resolved;});
    if(!video)media.addEventListener('error',()=>{card.hidden=true;});
    const scrim=document.createElement('span');scrim.className='media-scrim';
    const meta=document.createElement('span');meta.className='media-meta';
    const number=document.createElement('b');number.textContent=String(i+1).padStart(2,'0');
    const title=document.createElement('small');title.textContent=galleryTitle();
    meta.append(number,title);button.append(media,scrim,meta);
    button.addEventListener('click',()=>openLightbox(i));
    card.append(button);
    gallery.appendChild(card);
  });
  document.getElementById('resultCount').textContent=images.length;
}
function isVideo(src){return /^igc-media-video:|\.mp4(?:$|[?#])|\.webm(?:$|[?#])|\.mov(?:$|[?#])|\.m4v(?:$|[?#])/i.test(src);}
window.IGCGalleryEditor = {
  key: galleryKey,
  getImages: () => images.slice(),
  setImages: (nextImages) => {
    images = nextImages.slice();
    render();
  }
};
function openLightbox(i){
  current=(i+images.length)%images.length; scale=1; panX=panY=0; updateTransform();
  modal.classList.add('is-open'); document.body.classList.add('no-scroll'); updateLightbox();
}
function closeLightbox(){modal.classList.remove('is-open'); document.body.classList.remove('no-scroll');}
function updateTransform(){const target=lbVideo.hidden?mainImg:lbVideo;target.style.transform=`translate(${panX}px,${panY}px) scale(${scale})`; target.style.cursor=scale>1?'grab':'zoom-in';}
async function updateLightbox(){
  if(!images.length)return;
  const src=images[current],video=isVideo(src),resolved=await (window.IGCContent?.resolveMedia(src) || src);
  mainImg.hidden=video;lbVideo.hidden=!video;
  if(video){lbVideo.src=resolved;lbVideo.load();}
  else{lbVideo.pause();lbVideo.removeAttribute('src');mainImg.src=resolved;mainImg.alt=`${galleryTitle()} ${current+1}`;}
  counter.textContent=`${current+1} / ${images.length}`; caption.textContent=fileLabel(images[current]);
  thumbs.replaceChildren();
  images.forEach((thumbSrc,i)=>{
    const button=document.createElement('button');button.className=`thumb ${i===current?'active':''}`;button.setAttribute('aria-label',`Ir a ${isVideo(thumbSrc)?'vídeo':'fotografía'} ${i+1}`);
    const media=document.createElement(isVideo(thumbSrc)?'video':'img');
    if(media instanceof HTMLVideoElement){media.muted=true;media.preload='metadata';}
    else media.alt='';
    Promise.resolve(window.IGCContent?.resolveMedia(thumbSrc)||thumbSrc).then(resolvedThumb=>{media.src=resolvedThumb;});
    button.append(media);button.onclick=()=>{current=i;scale=1;panX=panY=0;updateTransform();updateLightbox();};thumbs.append(button);
  });
}
function step(n){current=(current+n+images.length)%images.length;scale=1;panX=panY=0;updateTransform();updateLightbox();}
document.getElementById('lbClose').onclick=closeLightbox;
document.getElementById('lbPrev').onclick=()=>step(-1);
document.getElementById('lbNext').onclick=()=>step(1);
document.getElementById('lbZoom').onclick=()=>{scale=scale===1?2:1;panX=panY=0;updateTransform();};
document.addEventListener('keydown',e=>{if(!modal.classList.contains('is-open'))return;if(e.key==='Escape')closeLightbox();if(e.key==='ArrowLeft')step(-1);if(e.key==='ArrowRight')step(1);if(e.key==='+'||e.key==='='){scale=Math.min(4,scale+.5);updateTransform();}if(e.key==='-'){scale=Math.max(1,scale-.5);updateTransform();}});
mainImg.addEventListener('wheel',e=>{e.preventDefault();scale=Math.max(1,Math.min(4,scale+(e.deltaY<0?.25:-.25)));if(scale===1)panX=panY=0;updateTransform();},{passive:false});
mainImg.addEventListener('dblclick',()=>{scale=scale===1?2:1;panX=panY=0;updateTransform();});
mainImg.addEventListener('mousedown',e=>{if(scale<=1)return;mainImg.dataset.drag='1';startX=e.clientX-panX;startY=e.clientY-panY;});
window.addEventListener('mouseup',()=>mainImg.dataset.drag='');
window.addEventListener('mousemove',e=>{if(mainImg.dataset.drag!=='1')return;panX=e.clientX-startX;panY=e.clientY-startY;updateTransform();});
let touchX=0;modal.addEventListener('touchstart',e=>{touchX=e.changedTouches[0].clientX;});modal.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-touchX;if(scale===1&&Math.abs(dx)>60)step(dx<0?1:-1);});
document.querySelectorAll('[data-filter]').forEach(btn=>btn.addEventListener('click',()=>{document.querySelectorAll('[data-filter]').forEach(b=>b.classList.remove('active'));btn.classList.add('active');}));
render();
