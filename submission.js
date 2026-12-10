(() => {
  if (!window.fetch || !window.FormData || !window.URLSearchParams || !window.AbortController) return;
  const pending = new WeakSet();
  const validReference = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
  const noticeFor = form => {
    let notice = form.parentElement.querySelector('[data-submission-notice]');
    if (!notice) {
      notice = document.createElement('div');
      notice.className = 'error-summary';
      notice.dataset.submissionNotice = '';
      notice.setAttribute('role', 'alert');
      notice.tabIndex = -1;
      form.before(notice);
    }
    return notice;
  };
  function showUncertain(form, button) {
    // Keep the originating language and key until delivery is resolved.
    form.dataset.submissionUncertain = '';
    const ar = document.documentElement.lang === 'ar';
    const uncertain = ar
      ? 'لم نتأكد من حفظ طلبك. بياناتك ما زالت هنا ويمكنك نسخها. أعد المحاولة بنفس البيانات للتحقق من الطلب.'
      : 'We could not confirm whether your request was saved. Your details are still here to copy. Retry with the same details so we can check the original request.';
    const notice = noticeFor(form);
    notice.textContent = uncertain;
    if (button && button.tagName === 'BUTTON') button.textContent = ar ? 'إعادة المحاولة بنفس الطلب' : 'Retry the same request';
    notice.focus();
  }
  function restoreFields(form, incoming, status) {
    // Keep editable controls, current text and existing change handlers. Server-rendered
    // wrappers supply their validation messages and the refreshed labels beside each field.
    for (const replacement of Array.from(incoming.elements)) {
      if (!replacement.name) continue;
      const current = form.elements.namedItem(replacement.name);
      if (!current || current.tagName !== replacement.tagName || current.type !== replacement.type) continue;
      if (current.type === 'hidden') {
        if (current.name === 'requestKey' && status !== 409 && validReference.test(current.value)) replacement.value = current.value;
        continue;
      }
      for (const attr of ['aria-invalid','aria-describedby']) {
        if (replacement.hasAttribute(attr)) current.setAttribute(attr, replacement.getAttribute(attr));
        else current.removeAttribute(attr);
      }
      replacement.replaceWith(current);
    }
    form.replaceChildren(...incoming.childNodes);
  }
  function showRejection(form, doc, status) {
    const summary = doc.querySelector('main .error-summary,main [role="alert"]');
    const returned = [...doc.querySelectorAll('main form[method="post"]')].find(candidate =>
      new URL(candidate.getAttribute('action'), location.href).pathname === new URL(form.action).pathname);
    if (!summary) return false;
    const notice = noticeFor(form);
    const prior = form.parentElement.querySelector('.error-summary:not([data-submission-notice])');
    if (prior) prior.remove();
    notice.replaceChildren(...Array.from(summary.childNodes, node => document.importNode(node,true)));
    if (returned) {
      restoreFields(form, document.importNode(returned, true), status);
      if (status === 409) delete form.dataset.submissionUncertain;
    } else {
      // A closed opportunity cannot be resent. Preserve the editable message for copying.
      form.dataset.submissionClosed = '';
      for (const submit of form.querySelectorAll('button[type="submit"],input[type="submit"]')) submit.disabled = true;
      const back = doc.querySelector('main a.text-link');
      if (back) notice.append(' ',document.importNode(back,true));
    }
    notice.focus();
    return true;
  }
  document.addEventListener('submit', async event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || form.method.toLowerCase() !== 'post' || !form.elements.namedItem('requestKey')) return;
    const target = new URL(form.action, location.href);
    if (target.origin !== location.origin || target.pathname.endsWith('/notes') || form.enctype !== 'application/x-www-form-urlencoded') return;
    event.preventDefault();
    if (pending.has(form) || form.hasAttribute('data-submission-closed')) return;
    const values = new URLSearchParams(new FormData(form));
    const buttons = [...form.querySelectorAll('button[type="submit"],input[type="submit"]')].filter(b => !b.disabled);
    pending.add(form);
    form.setAttribute('aria-busy','true');
    for (const button of buttons) button.disabled = true;
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 30000);
    let leaving = false;
    try {
      const response = await fetch(target, {method:'POST',body:values,credentials:'same-origin',mode:'same-origin',
        cache:'no-store',referrerPolicy:'same-origin',signal:controller.signal});
      const destination = new URL(response.url);
      if (response.redirected && response.ok && destination.origin === location.origin && destination.pathname.endsWith('/success')) {
        leaving = true;
        location.assign(destination.href);
        return;
      }
      if (response.status >= 400 && response.status < 500 && destination.origin === location.origin &&
          (response.headers.get('Content-Type') || '').includes('text/html')) {
        const rejection = new DOMParser().parseFromString(await response.text(), 'text/html');
        if (showRejection(form,rejection,response.status)) return;
      }
      showUncertain(form,buttons[0]);
    } catch {
      showUncertain(form,buttons[0]);
    } finally {
      window.clearTimeout(timer);
      if (!leaving) {
        pending.delete(form);
        form.removeAttribute('aria-busy');
        if (!form.hasAttribute('data-submission-closed')) {
          for (const button of buttons) button.disabled = false;
        }
      }
    }
  });
})();
