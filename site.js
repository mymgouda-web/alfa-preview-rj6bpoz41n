const button = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#primary-nav');
if (button && navigation) {
  const wide = window.matchMedia('(min-width: 64rem)');
  const update = () => {
    button.hidden = wide.matches;
    navigation.hidden = !wide.matches;
    button.setAttribute('aria-expanded', String(wide.matches));
    button.setAttribute('aria-label', wide.matches ? button.dataset.closeLabel : button.dataset.openLabel);
  };
  button.addEventListener('click', () => {
    const expanded = button.getAttribute('aria-expanded') === 'true';
    button.setAttribute('aria-expanded', String(!expanded));
    button.setAttribute('aria-label', expanded ? button.dataset.openLabel : button.dataset.closeLabel);
    navigation.hidden = expanded;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !wide.matches && !navigation.hidden) {
      navigation.hidden = true;
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-label', button.dataset.openLabel);
      button.focus();
    }
  });
  wide.addEventListener('change', update);
  update();
}
const summary = document.querySelector('.error-summary');
if (summary) summary.focus();
