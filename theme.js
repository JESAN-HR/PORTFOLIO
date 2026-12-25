// Each visit starts in light mode. A choice applies to this page only.
const themeButtons = document.querySelectorAll('.theme-switch button');
const themeColor = document.querySelector('meta[name="theme-color"]');

function setTheme(mode) {
  const root = document.documentElement;
  root.dataset.theme = mode;
  themeColor.content = getComputedStyle(root).getPropertyValue('--color-bg').trim();
  themeButtons.forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  });
}

setTheme('light');
themeButtons.forEach(button => {
  button.addEventListener('click', () => setTheme(button.dataset.mode));
});
