(() => {
  const section = document.getElementById('examples');
  if (!section) return;
  const track = section.querySelector('.examples-track');
  const slides = [...track.querySelectorAll('.examples-slide')];
  const previous = section.querySelector('.examples-prev');
  const next = section.querySelector('.examples-next');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const state = slides.map((slide, index) => ({slide, index, video: slide.querySelector('video'), visible: false, paused: false, manual: false}));
  // Recycle the ten actual slides, keeping a buffer on either side.
  // No cloned videos: playback, mute and pause state stay with each work.
  const buffer = 4;
  const delay = 3000;
  let step = 0, settling, timer, repositioning = false, moving = false;
  let touching = false, inView = false, autoEnabled = !reduced.matches;
  let leadingSlide = slides[0];
  const auto = document.createElement('button');
  auto.type = 'button';
  auto.className = 'examples-auto';
  auto.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path class="auto-pause" d="M6 4h4v16H6zm8 0h4v16h-4z"/><path class="auto-play" d="m7 4 13 8-13 8z"/></svg>';
  previous.parentElement.append(auto);
  previous.disabled = next.disabled = false;
  function paintAuto() {
    auto.classList.toggle('is-stopped', !autoEnabled);
    auto.setAttribute('aria-label', autoEnabled ? 'Приостановить автопрокрутку' : 'Включить автопрокрутку');
    auto.setAttribute('aria-pressed', String(!autoEnabled));
  }
  function scheduleAuto() {
    clearTimeout(timer);
    const focused = section.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
    const watching = state.some(item => item.visible && !item.video.muted && !item.video.paused);
    if (!autoEnabled || !inView || document.hidden || touching || focused || watching || moving || repositioning) return;
    timer = setTimeout(() => move(1), delay);
  }
  function reposition(first) {
    repositioning = true;
    track.classList.add('is-repositioning');
    const order = [...track.children];
    const start = (order.indexOf(first) - buffer + order.length) % order.length;
    // Only move items crossing the boundary; visible videos keep their elements.
    if (start <= order.length / 2) {
      for (let i = 0; i < start; i++) track.append(track.firstElementChild);
    } else {
      for (let i = start; i < order.length; i++) track.prepend(track.lastElementChild);
    }
    step = slides[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).gap);
    track.scrollTo({left: buffer * step, behavior:'instant'});
    leadingSlide = first;
    requestAnimationFrame(() => {
      track.classList.remove('is-repositioning');
      repositioning = false;
      moving = false;
      scheduleAuto();
    });
  }
  function settle() {
    if (repositioning || touching) return;
    const index = Math.round(track.scrollLeft / step);
    const first = track.children[index];
    moving = false;
    if (first && index !== buffer) reposition(first);
    else { if (first) leadingSlide = first; scheduleAuto(); }
  }
  function move(direction) {
    clearTimeout(timer);
    if (moving || repositioning) return;
    moving = true;
    track.scrollTo({left: track.scrollLeft + direction * step, behavior: reduced.matches ? 'instant' : 'smooth'});
    clearTimeout(settling);
    settling = setTimeout(settle, 180);
  }
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  track.addEventListener('keydown', event => {
    if (event.target !== track) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault(); move(event.key === 'ArrowRight' ? 1 : -1);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault(); reposition(event.key === 'Home' ? slides[0] : slides[slides.length - 1]);
    }
  });
  track.addEventListener('scroll', () => {
    if (repositioning) return;
    clearTimeout(timer);
    clearTimeout(settling);
    settling = setTimeout(settle, 180);
  }, {passive:true});
  track.addEventListener('scrollend', settle);
  new ResizeObserver(() => {
    const newStep = slides[0].getBoundingClientRect().width + parseFloat(getComputedStyle(track).gap);
    if (Math.abs(newStep - step) > .5) reposition(leadingSlide);
  }).observe(track);
  auto.addEventListener('click', () => {autoEnabled = !autoEnabled; paintAuto(); scheduleAuto();});
  track.addEventListener('pointerdown', () => {touching = true; scheduleAuto();}, {passive:true});
  window.addEventListener('pointerup', () => {if(touching){touching = false; clearTimeout(settling); settling = setTimeout(settle,180);}}, {passive:true});
  track.addEventListener('pointercancel', () => {touching = false; scheduleAuto();}, {passive:true});
  section.addEventListener('focusin', scheduleAuto);
  section.addEventListener('focusout', () => setTimeout(scheduleAuto,0));
  new IntersectionObserver(entries => {inView = entries[0].isIntersecting && entries[0].intersectionRatio >= .35; scheduleAuto();}, {threshold:[0,.35]}).observe(track);
  function sync(item) {
    if (item.visible && !document.hidden && !item.paused && (!reduced.matches || item.manual)) {
      if (!item.video.getAttribute('src')) item.video.src = item.video.dataset.src;
      item.video.play().catch(() => {});
    } else item.video.pause();
  }
  state.forEach(item => {
    const {slide, video, index} = item;
    const play = slide.querySelector('.examples-play');
    const sound = slide.querySelector('.examples-sound');
    video.muted = true;
    video.addEventListener('play', () => {
      slide.classList.add('is-playing');
      play.setAttribute('aria-label', `Приостановить видео ${index + 1}`);
    });
    video.addEventListener('pause', () => {
      slide.classList.remove('is-playing');
      play.setAttribute('aria-label', `Воспроизвести видео ${index + 1}`);
    });
    video.addEventListener('error', () => {slide.querySelector('.examples-error').hidden = false;});
    video.addEventListener('volumechange', () => {
      slide.classList.toggle('is-audible', !video.muted);
      sound.setAttribute('aria-pressed', String(!video.muted));
      sound.setAttribute('aria-label', `${video.muted ? 'Включить' : 'Выключить'} звук видео ${index + 1}`);
      scheduleAuto();
    });
    play.addEventListener('click', () => {
      item.paused = !video.paused;
      item.manual = !item.paused;
      sync(item);
      scheduleAuto();
    });
    sound.addEventListener('click', () => {
      const muted = !video.muted;
      state.forEach(other => {if (other !== item) other.video.muted = true;});
      video.muted = muted;
    });
  });
  const observer = new IntersectionObserver(entries => entries.forEach(entry => {
    const item = state.find(value => value.slide === entry.target);
    item.visible = entry.isIntersecting && entry.intersectionRatio >= .5;
    sync(item);
  }), {threshold:[0,.5]});
  state.forEach(item => observer.observe(item.slide));
  document.addEventListener('visibilitychange', () => {state.forEach(sync); scheduleAuto();});
  reduced.addEventListener('change', () => {
    if (reduced.matches) autoEnabled = false;
    state.forEach(item => {item.manual = false; sync(item);});
    paintAuto(); scheduleAuto();
  });
  paintAuto();
  reposition(slides[0]);
})();
