document.querySelectorAll('[data-enhanced]').forEach(el => { el.hidden = false; });
const filters = [...document.querySelectorAll('[data-filter]')];
filters.forEach(filter => filter.addEventListener('change', () => {
  const items = [...document.querySelectorAll('.pub-item')];
  items.forEach(item => { item.hidden = !filters.every(f => !f.value || item.dataset[f.dataset.filter] === f.value); });
  document.querySelector('#publication-empty').hidden = items.some(item => !item.hidden);
}));
document.querySelector('#project-filter')?.addEventListener('change', event => {
  const items = [...document.querySelectorAll('.project-item')];
  items.forEach(item => { item.hidden = event.target.value === 'featured' && item.dataset.featured !== 'true'; });
  document.querySelector('#project-empty').hidden = items.some(item => !item.hidden);
});

const nav = document.querySelector('.nav-links');
const sections = [...nav.querySelectorAll('a')]
  .map(link => ({ link, section: document.querySelector(link.hash) }))
  .filter(item => item.section);
let currentLink;
let requestedHash = location.hash;
let wasAtEnd = false;

function updateNavigation() {
  const page = document.documentElement;
  const atEnd = window.scrollY + page.clientHeight >= page.scrollHeight - 1;
  const anchorTop = parseFloat(getComputedStyle(page).scrollPaddingTop) || 0;
  const marker = Math.max(anchorTop, page.clientHeight * 0.2) + 1;
  let active;
  if (atEnd) {
    // The footer cannot always reach the marker. On tall screens Skills may
    // share its scroll position, so honor an explicit jump to either section.
    active = sections.find(({ link, section }) =>
      link.hash === requestedHash && section.getBoundingClientRect().top >= anchorTop - 1
    ) ?? sections.at(-1);
  } else {
    if (wasAtEnd) requestedHash = '';
    active = sections.findLast(({ section }) => section.getBoundingClientRect().top <= marker);
  }
  wasAtEnd = atEnd;
  if (currentLink === active?.link) return;
  currentLink?.removeAttribute('aria-current');
  currentLink = active?.link;
  currentLink?.setAttribute('aria-current', 'location');

  // Reveal the underlined link in the horizontal phone menu without moving the page.
  if (currentLink && nav.scrollWidth > nav.clientWidth) {
    const box = currentLink.getBoundingClientRect();
    const menu = nav.getBoundingClientRect();
    if (box.right > menu.right) nav.scrollLeft += box.right - menu.right;
    else if (box.left < menu.left) nav.scrollLeft += box.left - menu.left;
  }
}

window.addEventListener('scroll', updateNavigation, { passive: true });
window.addEventListener('resize', updateNavigation);
window.addEventListener('hashchange', () => {
  requestedHash = location.hash;
  updateNavigation();
});
window.addEventListener('pageshow', updateNavigation);
updateNavigation();
