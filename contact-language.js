// Keep an unsent draft in the live form while loading the other contact page.
// Only public context (a published farm and purpose) belongs in the request URL.
(() => {
  if (!document.querySelector('#contact-form form') || !window.fetch || !window.AbortController) return;
  let loading;
  let waitingForSubmission;
  let current = new URL(location.href);
  const selector = '#contact-form form';

  function destination(link, form) {
    const url = new URL(link.href);
    const purpose = form.elements.purpose;
    if (url.searchParams.has('purpose') || purpose.value !== purpose.options[0].value) {
      url.searchParams.set('purpose', purpose.value);
    }
    if (form.elements.farm.value) url.searchParams.set('farm', form.elements.farm.value);
    else url.searchParams.delete('farm');
    return url;
  }

  function cancelSwitch() {
    loading?.abort();
    loading = null;
    waitingForSubmission?.disconnect();
    waitingForSubmission = null;
  }

  function keepUncertainRequest(form) {
    if (!form?.hasAttribute('data-submission-uncertain')) return false;
    const notice = form.parentElement.querySelector('[data-submission-notice]');
    if (notice && !notice.querySelector('[data-language-hold]')) {
      const message = document.createElement('p');
      message.dataset.languageHold = '';
      message.textContent = document.documentElement.lang === 'ar'
        ? 'أعد محاولة هذا الطلب بنفس اللغة أولاً حتى يتأكد حفظه. يمكنك نسخ رسالتك الآن.'
        : 'Retry this request in the same language first so its delivery can be confirmed. You can copy your message now.';
      notice.append(message);
    }
    notice?.focus();
    return true;
  }

  function followHistory() {
    // A second traversal can return to the displayed language before the first GET settles.
    cancelSwitch();
    const target = new URL(location.href);
    if (target.pathname === current.pathname) {
      current = target;
      return;
    }
    const form = document.querySelector(selector);
    if (keepUncertainRequest(form)) {
      history.replaceState(history.state, '', current);
      return;
    }
    if (form?.getAttribute('aria-busy') === 'true') {
      waitingForSubmission = new MutationObserver(() => {
        if (form.getAttribute('aria-busy') !== 'true') followHistory();
      });
      waitingForSubmission.observe(form,{attributes:true,attributeFilter:['aria-busy']});
      return;
    }
    switchPage(target, false);
  }

  async function switchPage(url, addHistory) {
    const form = document.querySelector(selector);
    if (!form || form.getAttribute('aria-busy') === 'true') return;
    cancelSwitch();
    const request = new AbortController();
    loading = request;
    const startLocation = location.href;
    const isCurrent = () => loading === request && !request.signal.aborted &&
      location.href === startLocation && form.isConnected;
    try {
      const response = await fetch(url.pathname + url.search, {
        signal:request.signal, mode:'same-origin', credentials:'same-origin', cache:'no-store'
      });
      if (!response.ok || new URL(response.url).pathname !== url.pathname) throw new Error();
      const next = new DOMParser().parseFromString(await response.text(), 'text/html');
      const translated = next.querySelector(selector);
      const targetLanguage = url.pathname === '/en/contact' ? 'en' : 'ar';
      if (!translated || next.documentElement.lang !== targetLanguage) throw new Error();
      if (!isCurrent()) return;
      // Copy at the moment of the switch so edits made during loading are included.
      for (const control of form.elements) {
        const target = translated.elements.namedItem(control.name);
        if (!target || target.type !== control.type) continue;
        if (control.type === 'checkbox') target.checked = control.checked;
        else target.value = control.value;
      }
      if (addHistory) history.pushState(null, '', url);
      current = new URL(location.href);
      document.documentElement.lang = next.documentElement.lang;
      document.documentElement.dir = next.documentElement.dir;
      document.title = next.title;
      const metadata = 'meta[name="description"],meta[property],link[rel="alternate"],link[rel="canonical"]';
      for (const node of document.head.querySelectorAll(metadata)) node.remove();
      document.head.append(...next.head.querySelectorAll(metadata));
      document.body.replaceChildren(...next.body.childNodes);
      document.dispatchEvent(new Event('contact-language-changed'));
      const section = document.getElementById(url.hash.slice(1));
      if (section) {
        section.tabIndex = -1;
        section.focus();
        section.scrollIntoView();
      } else {
        document.querySelector('.language-switch').focus();
      }
    } catch {
      if (!isCurrent()) return;
      if (!addHistory) history.replaceState(null, '', current);
      const header = document.querySelector('.header-actions');
      let status = document.querySelector('[data-language-error]');
      if (!status) {
        status = document.createElement('span');
        status.dataset.languageError = '';
        status.setAttribute('role','alert');
        header.after(status);
      }
      status.textContent = document.documentElement.lang === 'ar'
        ? 'تعذّر تحميل اللغة الأخرى. رسالتك ما زالت هنا. حاول مرة أخرى.'
        : 'The other language could not be loaded. Your message is still here. Please try again.';
    } finally {
      if (loading === request) loading = null;
    }
  }

  document.addEventListener('click', event => {
    const link = event.target.closest('a.language-switch');
    const form = document.querySelector(selector);
    if (!link || !form || event.defaultPrevented || event.button !== 0 || event.ctrlKey ||
        event.metaKey || event.altKey || event.shiftKey) return;
    if (keepUncertainRequest(form)) {
      event.preventDefault();
      return;
    }
    const url = destination(link, form);
    const draft = ['name','email','phone','subject','message'].some(name=>form.elements[name].value) ||
      form.elements.consent.checked || form.elements.marketing.checked ||
      form.elements.replyLanguage.value !== document.documentElement.lang;
    if (!draft) {
      link.href = url.href;
      return;
    }
    event.preventDefault();
    switchPage(url, true);
  });
  document.addEventListener('submit', () => {
    cancelSwitch();
    if (location.pathname !== current.pathname) window.setTimeout(followHistory, 0);
  }, true);
  window.addEventListener('popstate', followHistory);
})();
