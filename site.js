let navigationListeners;
function initializeNavigation() {
  navigationListeners?.abort();
  navigationListeners = new AbortController();
  const {signal} = navigationListeners;
  const languageSwitch = document.querySelector('.language-switch');
  if (languageSwitch) {
    const preserveSection = () => {
      const peer = new URL(languageSwitch.href);
      const fragment = window.location.hash;
      peer.hash = fragment && document.getElementById(fragment.slice(1)) ? fragment : '';
      languageSwitch.href = peer.pathname + peer.search + peer.hash;
    };
    window.addEventListener('hashchange', preserveSection, {signal});
    preserveSection();
  }
  const importerVariety = document.querySelector('[data-importer-variety]');
  if (importerVariety && languageSwitch) {
    importerVariety.addEventListener('change', () => {
      const peer = new URL(languageSwitch.href);
      peer.search = '';
      if (importerVariety.value !== 'general' && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(importerVariety.value)) {
        peer.searchParams.set('variety', importerVariety.value);
      }
      languageSwitch.href = peer.pathname + peer.search + peer.hash;
    });
  }
  const menu = document.querySelector('.header-menu');
  if (menu) {
    const toggle = menu.querySelector('summary');
    menu.addEventListener('toggle', () => {
      toggle.setAttribute('aria-label', menu.open ? toggle.dataset.closeLabel : toggle.dataset.openLabel);
      if (menu.open && menu.contains(document.activeElement)) menu.querySelector('nav a')?.focus();
    });
    document.addEventListener('click', event => {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    }, {signal});
    menu.addEventListener('focusout', event => {
      if (event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && menu.open) {
        menu.open = false;
        toggle.focus();
      }
    }, {signal});
  }
}
initializeNavigation();
document.addEventListener('contact-language-changed', initializeNavigation);

const homeSlideshow = document.querySelector('[data-home-slideshow]');
if (homeSlideshow) {
  const slides = [...homeSlideshow.querySelectorAll('[data-home-slide]')];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let timer;
  const liveSlides = () => slides.filter(slide => !slide.hidden);
  const stop = () => {
    window.clearInterval(timer);
    timer = undefined;
  };
  const activate = slide => {
    for (const item of liveSlides()) item.classList.toggle('is-active', item === slide);
  };
  const next = () => {
    const available = liveSlides();
    if (available.length < 2) return;
    const current = Math.max(0, available.findIndex(slide => slide.classList.contains('is-active')));
    activate(available[(current + 1) % available.length]);
  };
  const start = () => {
    stop();
    const available = liveSlides();
    if (!available.some(slide => slide.classList.contains('is-active')) && available[0]) activate(available[0]);
    if (!reducedMotion.matches && available.length > 1 && !document.hidden) timer = window.setInterval(next, 5500);
  };
  const fallback = slide => {
    if (slide.hidden) return;
    const wasActive = slide.classList.contains('is-active');
    slide.hidden = true;
    slide.classList.remove('is-active');
    const available = liveSlides();
    if (wasActive && available[0]) activate(available[0]);
    start();
  };
  for (const slide of slides) {
    slide.addEventListener('error', () => fallback(slide), {once:true});
    if (slide.complete && slide.naturalWidth === 0) fallback(slide);
  }
  if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', start);
  else reducedMotion.addListener(start);
  document.addEventListener('visibilitychange', start);
  start();
}

const summary = document.querySelector('.error-summary');
if (summary) summary.focus();

for (const printButton of document.querySelectorAll('[data-print-document]')) {
  printButton.addEventListener('click', () => window.print());
  printButton.hidden = false;
}

const copyButton = document.querySelector('[data-copy-variety]');
const meetingLink = document.querySelector('#meeting-link');
const meetingCopy = document.querySelector('[data-copy-meeting]');
const meetingStatus = document.querySelector('[data-meeting-status]');
if (meetingLink && meetingCopy && meetingStatus && navigator.clipboard?.writeText) {
  const arabic = document.documentElement.lang === 'ar';
  meetingCopy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(meetingLink.value);
      meetingStatus.textContent = arabic ? 'تم نسخ رابط الملف.' : 'Document link copied.';
    } catch {
      meetingLink.focus();
      meetingLink.select();
      meetingStatus.textContent = arabic ? 'الرابط محدد. اختر نسخ من قائمة جهازك.' : 'Link selected. Choose Copy on your device.';
    }
  });
  meetingCopy.hidden = false;
}
const varietyNames = document.querySelector('[data-variety-names]');
const copyStatus = document.querySelector('[data-copy-status]');
if (copyButton && varietyNames && copyStatus && navigator.clipboard?.writeText) {
  const arabic = document.documentElement.lang === 'ar';
  copyButton.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(varietyNames.textContent.trim());
      copyStatus.textContent = arabic ? 'تم نسخ الاسمين.' : 'Both names copied.';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(varietyNames);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      copyStatus.textContent = arabic ? 'الاسمان محددان. اختر نسخ من قائمة جهازك.' : 'Both names are selected. Choose Copy on your device.';
    }
  });
  copyButton.hidden = false;
}
