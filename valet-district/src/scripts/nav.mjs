const header = document.querySelector('.site-header');
const toggle = header.querySelector('.nav-toggle');
const setOpen = (open) => {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.textContent = open ? 'Close' : 'Menu';
  header.classList.toggle('open', open);
};
header.classList.add('scripted');
toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
header.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && header.classList.contains('open')) {
    setOpen(false);
    toggle.focus();
  }
});
// Same-page links such as /contact/#quote do not reload, so close the menu.
header.querySelector('nav').addEventListener('click', (event) => {
  if (event.target.closest('a')) setOpen(false);
});
