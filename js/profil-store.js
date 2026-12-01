const kunciProfil = 'perpustakaanKotaMadiun.profil.v1';

function dataProfilValid(data) {
  return data
    && typeof data.nama === 'string'
    && typeof data.nomor === 'string'
    && typeof data.foto === 'string'
    && (data.foto === '' || data.foto.startsWith('data:image/'))
    && typeof data.banner === 'string'
    && (data.banner === '' || data.banner.startsWith('data:image/'));
}

function profilBawaan() {
  return { nama: 'Nama Anggota', nomor: '', foto: '', banner: '' };
}

window.profilStore = {
  bawaan: profilBawaan,

  baca() {
    const isi = window.localStorage.getItem(kunciProfil);
    if (!isi) {
      return profilBawaan();
    }

    const data = JSON.parse(isi);
    if (!dataProfilValid(data)) {
      throw new Error('Data profil tersimpan tidak valid.');
    }
    return data;
  },

  simpan(data) {
    if (!dataProfilValid(data)) {
      throw new Error('Data profil tidak dapat disimpan karena formatnya tidak valid.');
    }
    window.localStorage.setItem(kunciProfil, JSON.stringify(data));
  },

  // Menyamakan foto profil kecil di header semua halaman dengan foto pilihan user.
  terapkanFotoHeader() {
    let foto = '';
    try {
      foto = this.baca().foto;
    } catch (error) {
      foto = '';
    }

    document.querySelectorAll('.foto-profil').forEach((gambar) => {
      if (!gambar.dataset.fotoBawaan) {
        gambar.dataset.fotoBawaan = gambar.getAttribute('src');
      }
      gambar.src = foto || gambar.dataset.fotoBawaan;
    });
  }
};

window.profilStore.terapkanFotoHeader();