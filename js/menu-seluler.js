const tombolMenu = document.querySelector('.menu-toggle');
const navigasiUtama = document.querySelector('.menu');
const headerIsi = tombolMenu?.closest('.header-isi');

if (tombolMenu && navigasiUtama && headerIsi) {
  function aturMenu(terbuka) {
    headerIsi.classList.toggle('menu-terbuka', terbuka);
    tombolMenu.setAttribute('aria-expanded', String(terbuka));
    tombolMenu.setAttribute('aria-label', terbuka ? 'Tutup menu navigasi' : 'Buka menu navigasi');
  }

  tombolMenu.addEventListener('click', () => {
    aturMenu(tombolMenu.getAttribute('aria-expanded') !== 'true');
  });

  navigasiUtama.addEventListener('click', (event) => {
    if (event.target.closest('a')) aturMenu(false);
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && tombolMenu.getAttribute('aria-expanded') === 'true') {
      aturMenu(false);
      tombolMenu.focus();
    }
  });
}
