
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));


document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('year').textContent = new Date().getFullYear();

  initHeadlineAnimation();
  initScrollAnimations();
  initSmoothScrolling();
  initCursor();
  initMagnetic();
  initProjectHoverGlass();
  initContactForm();
});


function initSmoothScrolling() {
  document.querySelectorAll('a[href^="#"]').forEach(a=>{
    a.addEventListener('click', (e)=>{
      const target = document.querySelector(a.getAttribute('href'));
      if(target){
        e.preventDefault();
        target.scrollIntoView({behavior:'smooth', block:'start'});
      }
    });
  });
}


function initHeadlineAnimation(){
  const headline = document.getElementById('headline');
  const text = headline.textContent.trim();
  headline.innerHTML = '';
  // wrap each character
  text.split('').forEach((ch, i) => {
    const span = document.createElement('span');
    span.textContent = ch === ' ' ? '\u00A0' : ch;
    span.style.display = 'inline-block';
    span.style.opacity = '0';
    span.style.transform = 'translateY(12px)';
    span.style.transition = `opacity 420ms ease ${i * 45}ms, transform 520ms cubic-bezier(.2,.9,.2,1) ${i * 45}ms`;
    headline.appendChild(span);
  });
  // animate in on next frame
  requestAnimationFrame(()=> {
    headline.querySelectorAll('span').forEach(s=>{
      s.style.opacity = '1';
      s.style.transform = 'translateY(0)';
    });
  });
}

/* ---------- Scroll animations using IntersectionObserver ---------- */
function initScrollAnimations(){
  const observer = new IntersectionObserver((entries)=>{
    entries.forEach(entry=>{
      if(entry.isIntersecting){
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  }, {threshold: 0.14});
  $$('[data-animate]').forEach(el=>observer.observe(el));
}

/* ---------- Custom Cursor (dot + ring) with velocity / trail ---------- */
function initCursor(){
  const dot = document.getElementById('cursor-dot');
  const ring = document.getElementById('cursor-ring');

  let lastX = 0, lastY = 0, lastTime = performance.now();
  let vx = 0, vy = 0;
  let ringScale = 1;

  // For simple trailing effect using requestAnimationFrame
  let pos = {x: window.innerWidth/2, y: window.innerHeight/2};
  let ringPos = {x: pos.x, y: pos.y};

  const ease = 0.16;
  const ringEase = 0.12;

  window.addEventListener('mousemove', (e)=>{
    pos.x = e.clientX;
    pos.y = e.clientY;

    // velocity
    const now = performance.now();
    const dt = Math.max(now - lastTime, 16);
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    vx = dx / dt;
    vy = dy / dt;
    lastX = e.clientX; lastY = e.clientY; lastTime = now;

    // change ring size based on speed
    const speed = Math.min(Math.hypot(vx,vy) * 1200, 140); // scaled
    const newSize = 44 + Math.min(speed, 80);
    ring.style.width = newSize + 'px';
    ring.style.height = newSize + 'px';

    // rotate ring slightly with velocity
    ring.style.transform = `translate3d(${ringPos.x - 50}px, ${ringPos.y - 50}px, 0) rotate(${(vx+vy)*400}deg)`;
  });

  // Mouse enter/leave to hide ring on out of window
  window.addEventListener('mouseleave', ()=>{ dot.style.opacity = '0'; ring.style.opacity = '0'; });
  window.addEventListener('mouseenter', ()=>{ dot.style.opacity = '1'; ring.style.opacity = '1'; });

  // animation loop
  function loop(){
    // lerp ring towards mouse
    ringPos.x += (pos.x - ringPos.x) * ringEase;
    ringPos.y += (pos.y - ringPos.y) * ringEase;

    // dot follow tightly
    const dotX = pos.x;
    const dotY = pos.y;

    dot.style.transform = `translate3d(${dotX}px, ${dotY}px, 0) translate(-50%,-50%)`;
    ring.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0) translate(-50%,-50%)`;

    // velocity based stretch: scaleX based on vx, vy
    const stretch = Math.min(1 + Math.hypot(vx, vy) * 8, 2.8);
    dot.style.width = (8 * (2 - Math.min(stretch,2))) + 'px';
    dot.style.height = (8 * Math.max(1, 2 - Math.min(stretch,2))) + 'px';
    dot.style.borderRadius = (50 - Math.min(Math.abs(vx*200),40)) + '%';

    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // Hover interactions: enlarge cursor for interactive elements
  const interactive = Array.from(document.querySelectorAll('a, button, [data-magnetic], .project-card, .btn'));
  interactive.forEach(el=>{
    el.addEventListener('pointerenter', ()=> {
      dot.style.transform += ' translateZ(0)';
      dot.style.width = '14px';
      dot.style.height = '14px';
      dot.style.background = 'white';
      dot.style.opacity = '0.98';
      ring.style.borderColor = 'rgba(123,225,199,0.6)';
    });
    el.addEventListener('pointerleave', ()=> {
      dot.style.width = '8px';
      dot.style.height = '8px';
      dot.style.background = 'var(--accent)';
      dot.style.opacity = '1';
      ring.style.borderColor = 'rgba(123,225,199,0.15)';
    });
  });
}

/* ---------- Magnetic buttons: gentle pull of element toward cursor ---------- */
function initMagnetic(){
  const magnets = $$('[data-magnetic]');

  // basic per-element mousemove binding
  magnets.forEach(el => {
    el.style.transition = 'transform 260ms cubic-bezier(.2,.9,.2,1)';
    el.addEventListener('pointermove', (ev) => {
      const rect = el.getBoundingClientRect();
      const mx = ev.clientX - (rect.left + rect.width / 2);
      const my = ev.clientY - (rect.top + rect.height / 2);
      const dist = Math.hypot(mx, my);
      const max = Math.min(80, Math.max(rect.width, rect.height));
      const strength = Math.max(0, 1 - dist / (max * 1.2));
      const tx = mx * (0.18 * strength);
      const ty = my * (0.18 * strength);
      const rx = mx * (0.02 * strength);
      el.style.transform = `translate(${tx}px, ${ty}px) rotate(${rx}deg)`;
      // visual hint
      el.classList.add('magnetic-active');
    });

    el.addEventListener('pointerleave', () => {
      el.style.transform = '';
      el.classList.remove('magnetic-active');
    });
  });
}

/* ---------- Glassmorphism hover for project and skill cards ---------- */
function initProjectHoverGlass(){
  const cards = $$('.project-card, .skill-card');

  cards.forEach(card=>{
    card.addEventListener('pointerenter', ()=>{
      card.classList.add('glass-hover');
    });
    card.addEventListener('pointerleave', ()=>{
      card.classList.remove('glass-hover');
    });
  });
}

/* ---------- Contact form (front-end validation only) ---------- */
function initContactForm(){
  const form = $('#contact-form');
  const msgEl = $('#form-msg');

  form.addEventListener('submit', (e)=>{
    e.preventDefault();
    const name = form.name.value.trim();
    const email = form.email.value.trim();
    const message = form.message.value.trim();

    if(!name || !email || !message){
      msgEl.textContent = 'Please fill all fields.';
      msgEl.style.color = 'tomato';
      return;
    }

    // simple email check
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){
      msgEl.textContent = 'Please enter a valid email.';
      msgEl.style.color = 'tomato';
      return;
    }

    // simulate send
    msgEl.textContent = 'Sending…';
    msgEl.style.color = 'var(--muted)';
    // Because we don't have a backend in this demo, show success message
    setTimeout(()=>{
      msgEl.textContent = 'Thanks! Your message has been prepared. (Demo mode — integrate a backend to actually send.)';
      msgEl.style.color = 'var(--accent)';
      form.reset();
    }, 900);
  });
}

/* ---------- Optional: keyboard accessibility for custom cursor users (hide cursor on keyboard nav) ---------- */
(function accessibilityCursor(){
  let keyboardMode = false;
  window.addEventListener('keydown', (e)=>{
    if(e.key === 'Tab' && !keyboardMode){
      keyboardMode = true;
      document.getElementById('cursor-dot').style.opacity = '0';
      document.getElementById('cursor-ring').style.opacity = '0';
    }
  });
  window.addEventListener('mousedown', ()=>{
    if(keyboardMode){
      keyboardMode = false;
      document.getElementById('cursor-dot').style.opacity = '1';
      document.getElementById('cursor-ring').style.opacity = '1';
    }
  });
})();
