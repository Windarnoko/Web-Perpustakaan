const ukuranFoto = { lebar: 320, tinggi: 320 };
const ukuranBanner = { lebar: 1600, tinggi: 480 };
const batasBerkas = 10 * 1024 * 1024;

const bannerProfil = document.querySelector('#banner-profil');
const fotoAnggota = document.querySelector('#foto-anggota');
const namaAnggota = document.querySelector('#nama-anggota');
const nomorAnggota = document.querySelector('#nomor-anggota');
const pesanProfilError = document.querySelector('#pesan-profil-error');
const fotoBawaan = fotoAnggota.getAttribute('src');

const dialogEdit = document.querySelector('#dialog-edit-profil');
const formEdit = document.querySelector('#form-edit-profil');
const inputNama = document.querySelector('#input-nama');
const inputNomor = document.querySelector('#input-nomor');
const inputFoto = document.querySelector('#input-foto');
const inputBanner = document.querySelector('#input-banner');
const pratinjauFoto = document.querySelector('#pratinjau-foto');
const pratinjauBanner = document.querySelector('#pratinjau-banner');
const pesanEdit = document.querySelector('#pesan-edit-profil');
const dialogKta = document.querySelector('#dialog-kta');

let rancangan = { foto: '', banner: '' };

function tampilkanNotifikasiProfil(teks, gagal) {
  let notifikasi = document.querySelector('#notifikasi-koleksi');
  if (!notifikasi) {
    notifikasi = document.createElement('p');
    notifikasi.id = 'notifikasi-koleksi';
    notifikasi.className = 'notifikasi-koleksi';
    notifikasi.setAttribute('role', 'status');
    document.body.append(notifikasi);
  }

  notifikasi.textContent = teks;
  notifikasi.classList.remove('terlihat');
  notifikasi.classList.toggle('gagal', Boolean(gagal));
  void notifikasi.offsetWidth;
  notifikasi.classList.add('terlihat');
  window.clearTimeout(notifikasi.timerNotifikasi);
  notifikasi.timerNotifikasi = window.setTimeout(() => {
    notifikasi.classList.remove('terlihat');
  }, 3200);
}

function bacaProfil() {
  try {
    pesanProfilError.hidden = true;
    return window.profilStore.baca();
  } catch (error) {
    console.error(error);
    pesanProfilError.textContent =
      'Data profil tidak dapat dibaca dari penyimpanan browser. Menampilkan profil bawaan.';
    pesanProfilError.hidden = false;
    return window.profilStore.bawaan();
  }
}

function terapkanBanner(elemen, banner) {
  elemen.style.backgroundImage = banner ? `url("${banner}")` : '';
}

/* Identitas */
function tampilkanProfil() {
  const profil = bacaProfil();
  const nomor = profil.nomor.trim() || '-';

  namaAnggota.textContent = profil.nama;
  nomorAnggota.textContent = nomor;
  fotoAnggota.src = profil.foto || fotoBawaan;
  terapkanBanner(bannerProfil, profil.banner);

  document.querySelector('#nama-kta').textContent = profil.nama;
  document.querySelector('#nomor-kta').textContent = nomor;
  document.querySelector('#foto-kta').src = profil.foto || fotoBawaan;

  window.profilStore.terapkanFotoHeader();
}

/* Daftar buku dan carousel */
function ambilIdValid(daftarId) {
  return daftarId.filter((id) => window.dataBukuPerpustakaan[id]);
}

function buatSampul(idBuku) {
  const buku = window.dataBukuPerpustakaan[idBuku];

  const tautan = document.createElement('a');
  tautan.className = 'sampul-profil';
  tautan.href = `detail-buku.html?id=${encodeURIComponent(idBuku)}`;
  tautan.title = buku.judul;

  const sampul = document.createElement('img');
  sampul.src = buku.sampul;
  sampul.alt = `Sampul ${buku.judul}`;
  sampul.loading = 'lazy';
  tautan.append(sampul);
  return tautan;
}

function langkahHalaman(jalur) {
  const jarak = parseFloat(window.getComputedStyle(jalur).columnGap) || 0;
  return jalur.clientWidth + jarak;
}

function perbaruiTitik(jalur, titik) {
  const langkah = langkahHalaman(jalur);
  const halaman = Math.max(1, Math.ceil((jalur.scrollWidth - jalur.clientWidth) / langkah - 0.05) + 1);
  const diAkhir = jalur.scrollLeft + jalur.clientWidth >= jalur.scrollWidth - 2;
  const aktif = diAkhir ? halaman - 1 : Math.min(halaman - 1, Math.round(jalur.scrollLeft / langkah));

  if (titik.childElementCount !== halaman) {
    titik.replaceChildren();
    for (let nomor = 0; nomor < halaman; nomor += 1) {
      const tombol = document.createElement('button');
      tombol.type = 'button';
      tombol.setAttribute('aria-label', `Halaman ${nomor + 1} dari ${halaman}`);
      tombol.addEventListener('click', () => {
        jalur.scrollTo({ left: nomor * langkahHalaman(jalur), behavior: 'smooth' });
      });
      titik.append(tombol);
    }
  }

  titik.hidden = halaman <= 1;
  Array.from(titik.children).forEach((tombol, nomor) => {
    tombol.setAttribute('aria-current', String(nomor === aktif));
  });
}

function tampilkanDaftar({ idJalur, idTitik, idCarousel, idPesan, idLihatSemua, daftarId }) {
  const jalur = document.querySelector(idJalur);
  const titik = document.querySelector(idTitik);
  const carousel = document.querySelector(idCarousel);

  jalur.replaceChildren(...daftarId.map(buatSampul));
  jalur.scrollLeft = 0;

  const adaBuku = daftarId.length > 0;
  carousel.hidden = !adaBuku;
  document.querySelector(idPesan).hidden = adaBuku;
  document.querySelector(idLihatSemua).hidden = !adaBuku;

  if (adaBuku) {
    perbaruiTitik(jalur, titik);
    if (!jalur.dataset.terpasang) {
      jalur.dataset.terpasang = 'ya';
      jalur.addEventListener('scroll', () => perbaruiTitik(jalur, titik), { passive: true });
      window.addEventListener('resize', () => perbaruiTitik(jalur, titik));
    }
  }
}

function tampilkanKoleksiProfil() {
  let data = { favorit: [], koleksi: [] };
  let jumlahDipinjam = 0;
  let gagalBaca = false;

  try {
    data = window.koleksiStore.baca();
  } catch (error) {
    gagalBaca = true;
  }

  try {
    jumlahDipinjam = window.penyimpananPeminjaman.baca().length;
  } catch (error) {
    gagalBaca = true;
  }

  if (gagalBaca) {
    pesanProfilError.textContent =
      'Sebagian data koleksi atau peminjaman tidak dapat dibaca dari penyimpanan browser.';
    pesanProfilError.hidden = false;
  }

  const favorit = ambilIdValid(data.favorit);
  const disimpan = ambilIdValid(Array.from(new Set(data.koleksi.flatMap((koleksi) => koleksi.buku))));

  document.querySelector('#jumlah-favorit').textContent = favorit.length;
  document.querySelector('#jumlah-disimpan').textContent = disimpan.length;
  document.querySelector('#jumlah-dipinjam').textContent = jumlahDipinjam;

  tampilkanDaftar({
    idJalur: '#daftar-favorit',
    idTitik: '#titik-favorit',
    idCarousel: '#carousel-favorit',
    idPesan: '#pesan-favorit',
    idLihatSemua: '#semua-favorit',
    daftarId: favorit
  });
  tampilkanDaftar({
    idJalur: '#daftar-disimpan',
    idTitik: '#titik-disimpan',
    idCarousel: '#carousel-disimpan',
    idPesan: '#pesan-disimpan',
    idLihatSemua: '#semua-disimpan',
    daftarId: disimpan
  });
}

/* Ubah gambar: dipotong dan dikecilkan agar muat di penyimpanan browser */
async function olahGambar(berkas, { lebar, tinggi }) {
  if (!berkas.type.startsWith('image/')) {
    throw new Error('Berkas harus berupa gambar.');
  }
  if (berkas.size > batasBerkas) {
    throw new Error('Ukuran gambar terlalu besar. Pilih gambar di bawah 10 MB.');
  }

  let bitmap;
  try {
    bitmap = await window.createImageBitmap(berkas);
  } catch (error) {
    throw new Error('Gambar tidak dapat dibaca. Coba pilih berkas lain.');
  }

  const kanvas = document.createElement('canvas');
  kanvas.width = lebar;
  kanvas.height = tinggi;
  const konteks = kanvas.getContext('2d');
  const skala = Math.max(lebar / bitmap.width, tinggi / bitmap.height);
  const lebarGambar = bitmap.width * skala;
  const tinggiGambar = bitmap.height * skala;

  konteks.fillStyle = '#ffffff';
  konteks.fillRect(0, 0, lebar, tinggi);
  konteks.drawImage(bitmap, (lebar - lebarGambar) / 2, (tinggi - tinggiGambar) / 2, lebarGambar, tinggiGambar);
  bitmap.close();
  return kanvas.toDataURL('image/jpeg', 0.85);
}

function tampilkanPesanEdit(teks) {
  pesanEdit.textContent = teks;
  pesanEdit.hidden = !teks;
}

function perbaruiPratinjau() {
  pratinjauFoto.src = rancangan.foto || fotoBawaan;
  terapkanBanner(pratinjauBanner, rancangan.banner);
}

function bukaEditProfil() {
  const profil = bacaProfil();
  rancangan = { foto: profil.foto, banner: profil.banner };
  inputNama.value = profil.nama;
  inputNomor.value = profil.nomor;
  inputFoto.value = '';
  inputBanner.value = '';
  tampilkanPesanEdit('');
  perbaruiPratinjau();
  dialogEdit.showModal();
  inputNama.focus();
}

function pilihGambar(input, kunci, ukuran) {
  input.addEventListener('change', async () => {
    const berkas = input.files[0];
    if (!berkas) {
      return;
    }

    try {
      rancangan[kunci] = await olahGambar(berkas, ukuran);
      tampilkanPesanEdit('');
      perbaruiPratinjau();
    } catch (error) {
      tampilkanPesanEdit(error.message);
    } finally {
      input.value = '';
    }
  });
}

pilihGambar(inputFoto, 'foto', ukuranFoto);
pilihGambar(inputBanner, 'banner', ukuranBanner);

document.querySelector('#hapus-foto').addEventListener('click', () => {
  rancangan.foto = '';
  perbaruiPratinjau();
});

document.querySelector('#hapus-banner').addEventListener('click', () => {
  rancangan.banner = '';
  perbaruiPratinjau();
});

formEdit.addEventListener('submit', (event) => {
  event.preventDefault();

  const nama = inputNama.value.trim();
  if (!nama) {
    tampilkanPesanEdit('Nama anggota tidak boleh kosong.');
    inputNama.focus();
    return;
  }

  try {
    window.profilStore.simpan({
      nama,
      nomor: inputNomor.value.trim(),
      foto: rancangan.foto,
      banner: rancangan.banner
    });
  } catch (error) {
    tampilkanPesanEdit(
      'Profil belum dapat disimpan. Penyimpanan browser penuh atau tidak tersedia; coba gunakan gambar yang lebih kecil.'
    );
    return;
  }

  dialogEdit.close();
  tampilkanProfil();
  tampilkanNotifikasiProfil('Profil berhasil diperbarui.');
});

document.querySelector('#tombol-edit-profil').addEventListener('click', bukaEditProfil);
document.querySelector('#tombol-kta').addEventListener('click', () => dialogKta.showModal());

document.querySelectorAll('[data-tutup-dialog]').forEach((tombol) => {
  tombol.addEventListener('click', () => tombol.closest('dialog').close());
});

[dialogEdit, dialogKta].forEach((dialog) => {
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      dialog.close();
    }
  });
});

function muatUlang() {
  tampilkanProfil();
  tampilkanKoleksiProfil();
}

window.addEventListener('pageshow', (event) => {
  if (event.persisted) {
    muatUlang();
  }
});
window.addEventListener('storage', muatUlang);

muatUlang();