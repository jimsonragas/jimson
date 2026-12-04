/* NAV: shadow on scroll and accessible mobile toggle */
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 24);
});

const hamburger = document.getElementById('hamburger');
const navLinks  = document.querySelector('.nav-links');

hamburger?.addEventListener('click', () => {
  const expanded = hamburger.getAttribute('aria-expanded') === 'true';
  hamburger.setAttribute('aria-expanded', String(!expanded));
  nav.classList.toggle('open');
  // reflect aria-hidden for the menu
  navLinks?.setAttribute('aria-hidden', String(expanded));
});

// Close mobile menu when a link is clicked
navLinks?.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    nav.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    navLinks.setAttribute('aria-hidden', 'true');
  });
});

// Close menu on Escape
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('open')) {
    nav.classList.remove('open');
    hamburger.setAttribute('aria-expanded', 'false');
    hamburger.focus();
    navLinks.setAttribute('aria-hidden', 'true');
  }
});

// Split the project collection into a featured vertical showcase and a horizontal archive.
// Add the project-card--vertical class in the HTML to place additional cards in the showcase.
const projectList = document.querySelector('#projects .project-cards');
if (projectList) {
  const projectCards = [...projectList.querySelectorAll(':scope > .project-card')];
  if (projectCards.length) {
    const groups = [
      {
        className: 'project-group project-group--vertical',
        title: 'Vertical projects',
        description: 'Featured work, presented with room for the story and details.',
        cardClass: 'project-group__cards project-group__cards--vertical'
      },
      {
        className: 'project-group project-group--horizontal',
        title: 'Horizontal projects',
        description: 'More projects and experience, in a quick-to-scan format.',
        cardClass: 'project-group__cards project-group__cards--horizontal'
      }
    ].map(({ className, title, description, cardClass }) => {
      const section = document.createElement('section');
      section.className = className;
      const heading = document.createElement('div');
      heading.className = 'project-group__heading';
      const titleElement = document.createElement('h3');
      titleElement.className = 'project-group__title';
      titleElement.textContent = title;
      titleElement.id = `project-group-${className.includes('vertical') ? 'vertical' : 'horizontal'}`;
      const intro = document.createElement('p');
      intro.className = 'project-group__description';
      intro.textContent = description;
      const cards = document.createElement('div');
      cards.className = cardClass;
      section.setAttribute('aria-labelledby', titleElement.id);
      heading.append(titleElement, intro);
      section.append(heading, cards);
      return { section, cards };
    });

    projectCards.forEach((card, index) => {
      // The existing Featured project is the vertical lead; new projects default to horizontal.
      const isVertical = card.classList.contains('project-card--vertical') ||
        (index === 0 && card.querySelector('.project-badge'));
      card.classList.toggle('project-card--vertical', Boolean(isVertical));
      card.classList.toggle('project-card--horizontal', !isVertical);
      groups[isVertical ? 0 : 1].cards.append(card);
    });

    groups.forEach(({ section }) => {
      if (section.querySelector('.project-card')) projectList.append(section);
    });
    projectList.classList.add('project-groups');
  }
}

// Load the project layout as a small, isolated stylesheet so the rest of the site is unchanged.
const projectStylesheet = document.createElement('link');
projectStylesheet.rel = 'stylesheet';
projectStylesheet.href = 'projects.css';
document.head.append(projectStylesheet);

// SCROLL REVEAL
const reveals = document.querySelectorAll('.reveal');
const observer = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) entry.target.classList.add('in-view');
  });
}, { threshold: 0.12 });

reveals.forEach(el => observer.observe(el));

// CONTACT FORM: AJAX submit to Formspree with honeypot, status UI, optional redirect
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('contact-form');
  const statusEl = document.getElementById('form-status');
  if (!form || !statusEl) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Honeypot field (bots)
    const hp = form.querySelector('input[name="website"]');
    if (hp && hp.value) {
      // pretend success so bots are discouraged
      statusEl.textContent = '✓ Message sent';
      statusEl.className = 'form-status success';
      form.reset();
      return;
    }

    // client-side validation
    const fd = new FormData(form);
    const name = (fd.get('name') || '').toString().trim();
    const email = (fd.get('email') || '').toString().trim();
    const message = (fd.get('message') || '').toString().trim();
    if (!name || !email || !message) {
      statusEl.textContent = 'Please complete name, email and message.';
      statusEl.className = 'form-status error';
      return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const prevLabel = submitBtn ? submitBtn.textContent : 'Send Message';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending…';
    }
    statusEl.textContent = '';
    statusEl.className = 'form-status';

    try {
      const resp = await fetch(form.action, {
        method: form.method || 'POST',
        body: fd,
        headers: { 'Accept': 'application/json' }
      });

      if (resp.ok) {
        statusEl.textContent = '✓ Message sent — I will get back to you soon.';
        statusEl.className = 'form-status success';
        form.reset();

        // Optional: redirect after success (uncomment & set URL)
        // setTimeout(() => { window.location.href = '/thank-you.html'; }, 1400);
      } else {
        const data = await resp.json().catch(()=>null);
        const msg = data?.error || 'Something went wrong. Please try again later.';
        statusEl.textContent = msg;
        statusEl.className = 'form-status error';
      }
    } catch (err) {
      statusEl.textContent = 'Network error — please check your connection and try again.';
      statusEl.className = 'form-status error';
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = prevLabel;
      }
    }
  });

  // Copy email micro-interaction
  const emailLink = document.querySelector('.contact-detail a[href^="mailto:"]');
  if (emailLink) {
    const emailText = emailLink.getAttribute('href').replace('mailto:', '');
    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'copy-email-btn';
    copyBtn.title = 'Copy email address';
    copyBtn.textContent = 'Copy';
    copyBtn.style.marginLeft = '8px';
    emailLink.parentElement.appendChild(copyBtn);

    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(emailText);
        copyBtn.textContent = 'Copied';
        setTimeout(()=> copyBtn.textContent = 'Copy', 2000);
      } catch (err) {
        copyBtn.textContent = 'Copy';
      }
    });
  }
});


/* Motion enhancements: progress bar, subtle pointer parallax, dynamic-card hover */
(() => {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const progress = document.createElement('div');
  progress.className = 'scroll-progress';
  progress.setAttribute('role','presentation');
  document.body.appendChild(progress);
  let ticking = false;
  const updateProgress = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.width = (max > 0 ? Math.min(100, Math.max(0, window.scrollY / max * 100)) : 0) + '%';
    ticking = false;
  };
  window.addEventListener('scroll', () => { if (!ticking) { requestAnimationFrame(updateProgress); ticking = true; } }, {passive:true});
  updateProgress();

  const hero = document.querySelector('.hero');
  if (hero && !reduceMotion && matchMedia('(hover:hover) and (pointer:fine)').matches) {
    hero.addEventListener('pointermove', event => {
      const rect = hero.getBoundingClientRect();
      hero.style.setProperty('--spot-x', ((event.clientX-rect.left)/rect.width*100).toFixed(1)+'%');
      hero.style.setProperty('--spot-y', ((event.clientY-rect.top)/rect.height*100).toFixed(1)+'%');
    }, {passive:true});
    hero.addEventListener('pointerleave', () => {hero.style.setProperty('--spot-x','55%');hero.style.setProperty('--spot-y','40%');});
  }

  // Supabase-loaded project cards arrive asynchronously; delegate hover polish safely.
  document.querySelector('.project-cards')?.addEventListener('pointerover', event => {
    const card = event.target.closest('.project-card');
    if (card && !reduceMotion && matchMedia('(hover:hover)').matches) card.classList.add('pointer-hover');
  });
  document.querySelector('.project-cards')?.addEventListener('pointerout', event => {
    const card = event.target.closest('.project-card');
    if (card && !card.contains(event.relatedTarget)) card.classList.remove('pointer-hover');
  });
})();


/* Decorative blueprint SVG overlay, generated locally without external assets */
(() => {
  const hero = document.querySelector('.hero');
  if (!hero || hero.querySelector('.blueprint-overlay')) return;
  const overlay = document.createElement('div');
  overlay.className = 'blueprint-overlay';
  overlay.setAttribute('aria-hidden','true');
  overlay.innerHTML = '<svg viewBox="0 0 1440 720" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg"><g class="bp-faint" fill="none"><path d="M0 620C240 590 410 660 650 610S1120 570 1440 620M0 650C280 620 430 690 690 640S1120 610 1440 660M70 540L210 490L360 520L510 470L670 500M850 560C980 520 1160 530 1440 480"/></g><g class="bp-line"><!-- layered building mass and perspective facade --> <path d="M70 560V250L300 145L520 250V560M70 250L300 355L520 250M300 145V355M110 270V535M170 295V548M235 325V555M365 325V555M430 295V540M70 390L300 485L520 390M70 470L300 560L520 470M110 230L300 115L560 235M110 230V560M560 235V560M300 115V145M70 560H560"/><path d="M125 260L285 185L285 310L125 385ZM325 185L465 255V380L325 310ZM125 405L285 480V545L125 470ZM325 405L465 335V465L325 535" stroke-dasharray="7 6"/><!-- arched bridge deck, truss, piers --> <path d="M560 500H1400M560 485C700 485 760 360 900 360S1110 485 1400 485M560 500C700 500 760 375 900 375S1110 500 1400 500M650 485V500M730 450L730 485M810 390V485M900 360V485M990 390V485M1080 450V485M1170 475V485M1260 485V500M1360 485V500M700 468L810 390L900 360L990 390L1080 450L1170 475M700 468L810 485L900 485L990 485L1080 485L1170 485M790 485V590M820 485V590M775 590H835M1040 485V610M1070 485V610M1025 610H1085"/><!-- curving multilane road with animated centerline --> <path d="M620 720C760 650 850 600 970 575S1190 560 1440 650M680 720C820 650 900 615 1015 590S1230 575 1440 670M740 720C880 650 950 630 1060 605S1270 595 1440 690M800 720C930 660 1000 645 1105 620S1320 615 1440 710" stroke-dasharray="12 10"/><path d="M845 655L875 641M930 620L960 609M1030 600L1060 592M1150 590L1180 586M1280 600L1310 601" stroke-width="2"/></g><g><circle class="bp-dot" cx="300" cy="145" r="4"/><circle class="bp-dot" cx="900" cy="360" r="4"/><circle class="bp-dot" cx="1040" cy="610" r="4"/></g></svg>';
  hero.prepend(overlay);
})();


/* Accessible, persistent color-theme switch and responsive menu state */
(() => {
  const root = document.documentElement;
  const toggle = document.getElementById('theme-toggle');
  const applyTheme = theme => {
    const next = theme === 'light' ? 'light' : 'dark';
    root.setAttribute('data-theme', next);
    try { localStorage.setItem('jimson-theme', next); } catch (_) {}
    if (toggle) {
      toggle.textContent = next === 'dark' ? '☀' : '☾';
      toggle.setAttribute('aria-label', next === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
      toggle.title = next === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
    }
  };
  applyTheme(root.getAttribute('data-theme') || 'dark');
  toggle?.addEventListener('click', () => applyTheme(root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));

  const setMenuA11y = () => {
    const mobile = window.matchMedia('(max-width: 900px)').matches;
    const opened = nav?.classList.contains('open') || false;
    navLinks?.setAttribute('aria-hidden', String(mobile && !opened));
    if (!mobile) {
      nav?.classList.remove('open');
      hamburger?.setAttribute('aria-expanded','false');
    }
  };
  setMenuA11y();
  window.addEventListener('resize', setMenuA11y, {passive:true});
})();


/* Progressive enhancement: scroll progress and desktop ambient cursor halo */
(() => {
  if (document.querySelector('.fx-scroll-progress')) return;
  const bar=document.createElement('div');bar.className='fx-scroll-progress';bar.setAttribute('aria-hidden','true');document.body.append(bar);
  let ticking=false;
  const update=()=>{const max=document.documentElement.scrollHeight-innerHeight;bar.style.transform='scaleX('+(max>0?Math.min(1,scrollY/max):0)+')';ticking=false};
  addEventListener('scroll',()=>{if(!ticking){requestAnimationFrame(update);ticking=true}},{passive:true});update();
  if(matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)').matches){
    const halo=document.createElement('div');halo.className='fx-pointer-glow';halo.setAttribute('aria-hidden','true');document.body.append(halo);
    addEventListener('pointermove',e=>{halo.style.left=e.clientX+'px';halo.style.top=e.clientY+'px';halo.style.opacity='1'},{passive:true});
    addEventListener('pointerleave',()=>halo.style.opacity='0');
  }
})();


/* Pointer tilt is progressive enhancement and disabled for touch/reduced motion */
(() => {
 if(!matchMedia('(pointer:fine) and (prefers-reduced-motion:no-preference)').matches)return;
 const cards=document.querySelectorAll('#skills .skill-card,.sw-card,.project-card');
 cards.forEach(card=>{
  card.addEventListener('pointermove',e=>{
   const r=card.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
   card.style.transform='perspective(900px) translateY(-4px) rotateX('+((.5-y)*2.2)+'deg) rotateY('+((x-.5)*2.6)+'deg)';
  });
  card.addEventListener('pointerleave',()=>{card.style.transform=''});
 });
})();


/* Cinematic hero entrance: staged reveal, lightweight HUD and blueprint shimmer */
(() => {
  const hero = document.querySelector('#hero');
  if (!hero || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  hero.classList.add('hero-cinematic-ready');
  const text = hero.querySelector('.hero-text');
  const photo = hero.querySelector('.hero-photo-wrap');
  if (text) text.classList.add('hero-cinematic-text');
  if (photo) photo.classList.add('hero-cinematic-photo');
  const frame = hero.querySelector('.hero-photo-frame');
  if (frame && !frame.querySelector('.hero-scanline')) {
    const scan = document.createElement('span');
    scan.className = 'hero-scanline';
    scan.setAttribute('aria-hidden','true');
    frame.append(scan);
  }
})();


/* Interactive 3D blueprint parallax: subtle, pointer-only and accessibility-aware */
(() => {
 const hero=document.querySelector('#hero'), overlay=hero?.querySelector('.blueprint-overlay'), svg=overlay?.querySelector('svg');
 if(!hero||!overlay||!svg||!matchMedia('(pointer:fine)').matches||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 svg.style.transformOrigin='50% 50%';
 let raf=0,tx=0,ty=0;
 hero.addEventListener('pointermove',e=>{
  const r=hero.getBoundingClientRect();tx=((e.clientX-r.left)/r.width-.5);ty=((e.clientY-r.top)/r.height-.5);
  if(!raf)raf=requestAnimationFrame(()=>{svg.style.transform='perspective(1100px) rotateY('+(-tx*3.2)+'deg) rotateX('+(ty*2.4)+'deg) scale(1.035)';overlay.style.opacity='.48';raf=0});
 },{passive:true});
 hero.addEventListener('pointerleave',()=>{svg.style.transform='';overlay.style.opacity='';},{passive:true});
})();


/* Profile holographic HUD: decorative telemetry, responsive and non-interactive */
(() => {
 const hero=document.querySelector('#hero'), frame=hero?.querySelector('.hero-photo-frame');
 if(!frame||frame.querySelector('.profile-hud'))return;
 const hud=document.createElement('div');hud.className='profile-hud';hud.setAttribute('aria-hidden','true');
 hud.innerHTML='';
 frame.append(hud);
})();


/* CAD-style construction strokes: progressively trace schematic paths, safely respecting reduced motion */
(() => {
 const svg=document.querySelector('#hero .blueprint-overlay svg');
 if(!svg||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
 const paths=[...svg.querySelectorAll('.bp-line path')];
 paths.forEach((p,i)=>{
  try{const len=p.getTotalLength();p.style.setProperty('--trace-length',String(Math.ceil(len)));p.style.setProperty('--trace-delay',(i*.7)+'s');p.classList.add('bp-trace');}catch(_){ }
 });
})();
