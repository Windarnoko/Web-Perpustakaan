const parameterBaca = new URLSearchParams(window.location.search);
const idBukuBaca = parameterBaca.get('id');
const bukuBaca = Object.prototype.hasOwnProperty.call(window.dataBukuPerpustakaan, idBukuBaca)
  ? window.dataBukuPerpustakaan[idBukuBaca]
  : null;
const judulBukuBaca = document.querySelector('#judul-buku-baca');
const pengarangBukuBaca = document.querySelector('#pengarang-buku-baca');
const kembaliDetail = document.querySelector('#kembali-detail');
const pesanPembaca = document.querySelector('#pesan-pembaca');
const kontrolPembaca = document.querySelector('#pembaca-kontrol');
const kanvasPembaca = document.querySelector('#pembaca-kanvas');
const kanvasPdf = document.querySelector('#halaman-pdf');
const tombolHalamanSebelumnya = document.querySelector('#halaman-sebelumnya');
const tombolHalamanBerikutnya = document.querySelector('#halaman-berikutnya');
const formLompatHalaman = document.querySelector('#form-lompat-halaman');
const nomorHalamanInput = document.querySelector('#nomor-halaman');
const jumlahHalaman = document.querySelector('#jumlah-halaman');
const tombolLompatHalaman = document.querySelector('#tombol-lompat-halaman');
const tombolModeLayarPenuh = document.querySelector('#mode-layar-penuh');
const infoHalaman = document.querySelector('#info-halaman');

function tampilkanKesalahanPembaca(pesan, error) {
  pesanPembaca.textContent = pesan;
  pesanPembaca.setAttribute('role', 'alert');
  pesanPembaca.hidden = false;
  kontrolPembaca.hidden = true;
  kanvasPembaca.hidden = true;
  if (error) console.error(error);
}

if (!bukuBaca || !bukuBaca.fileBaca) {
  document.title = 'E-book tidak ditemukan - Perpustakaan Kota Madiun';
  tampilkanKesalahanPembaca('E-book tidak ditemukan atau belum tersedia untuk dibaca.');
} else {
  document.title = `Baca ${bukuBaca.judul} - Perpustakaan Kota Madiun`;
  judulBukuBaca.textContent = bukuBaca.judul;
  pengarangBukuBaca.textContent = bukuBaca.pengarang;
  kembaliDetail.href = `detail-buku.html?id=${encodeURIComponent(idBukuBaca)}`;

  let dokumenPdf;
  let halamanAktif = 1;
  let halamanSedangDitampilkan = false;
  let halamanMenunggu = null;
  let perluRenderUlang = false;

  async function tampilkanHalaman(nomorHalaman) {
    if (halamanSedangDitampilkan) return;
    halamanSedangDitampilkan = true;
    tombolHalamanSebelumnya.disabled = true;
    tombolHalamanBerikutnya.disabled = true;
    nomorHalamanInput.disabled = true;
    tombolLompatHalaman.disabled = true;
    try {
      const halaman = await dokumenPdf.getPage(nomorHalaman);
      const ukuranAsli = halaman.getViewport({ scale: 1 });
      const lebarTersedia = kanvasPembaca.clientWidth;
      const tinggiTersedia = kanvasPembaca.clientHeight;
      const skala = Math.min(
        lebarTersedia / ukuranAsli.width,
        tinggiTersedia / ukuranAsli.height,
        1.6
      );
      const skalaLayar = window.devicePixelRatio || 1;
      const viewport = halaman.getViewport({ scale: skala * skalaLayar });
      const konteks = kanvasPdf.getContext('2d');

      kanvasPdf.width = Math.floor(viewport.width);
      kanvasPdf.height = Math.floor(viewport.height);
      kanvasPdf.style.width = `${Math.floor(viewport.width / skalaLayar)}px`;
      kanvasPdf.style.height = `${Math.floor(viewport.height / skalaLayar)}px`;

      await halaman.render({ canvasContext: konteks, viewport }).promise;
      halamanAktif = nomorHalaman;
      nomorHalamanInput.value = String(halamanAktif);
      infoHalaman.textContent = `Halaman ${halamanAktif} dari ${dokumenPdf.numPages}`;
    } finally {
      halamanSedangDitampilkan = false;
      tombolHalamanSebelumnya.disabled = halamanAktif === 1;
      tombolHalamanBerikutnya.disabled = !dokumenPdf || halamanAktif === dokumenPdf.numPages;
      nomorHalamanInput.disabled = !dokumenPdf;
      tombolLompatHalaman.disabled = !dokumenPdf;
      if (perluRenderUlang) {
        perluRenderUlang = false;
        halamanMenunggu = null;
        mintaHalaman(halamanAktif);
      } else if (halamanMenunggu !== null) {
        const halamanBerikutnya = halamanMenunggu;
        halamanMenunggu = null;
        if (halamanBerikutnya !== halamanAktif) mintaHalaman(halamanBerikutnya);
      }
    }
  }

  function mintaHalaman(nomorHalaman) {
    if (halamanSedangDitampilkan) {
      halamanMenunggu = nomorHalaman;
      return;
    }
    tampilkanHalaman(nomorHalaman).catch((error) => {
      tampilkanKesalahanPembaca('Halaman e-book tidak dapat ditampilkan.', error);
    });
  }

  tombolHalamanSebelumnya.addEventListener('click', () => {
    if (halamanAktif > 1) mintaHalaman(halamanAktif - 1);
  });
  tombolHalamanBerikutnya.addEventListener('click', () => {
    if (halamanAktif < dokumenPdf.numPages) mintaHalaman(halamanAktif + 1);
  });
  nomorHalamanInput.addEventListener('input', () => {
    nomorHalamanInput.setCustomValidity('');
  });
  formLompatHalaman.addEventListener('submit', (event) => {
    event.preventDefault();
    const halamanTujuan = Number(nomorHalamanInput.value);
    if (!Number.isInteger(halamanTujuan) || halamanTujuan < 1 || halamanTujuan > dokumenPdf.numPages) {
      nomorHalamanInput.setCustomValidity(`Masukkan nomor halaman dari 1 sampai ${dokumenPdf.numPages}.`);
      nomorHalamanInput.reportValidity();
      return;
    }
    nomorHalamanInput.setCustomValidity('');
    mintaHalaman(halamanTujuan);
  });
  tombolModeLayarPenuh.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement === kontrolPembaca.parentElement) {
        await document.exitFullscreen();
      } else {
        await kontrolPembaca.parentElement.requestFullscreen();
      }
    } catch (error) {
      pesanPembaca.textContent = 'Mode layar penuh tidak tersedia di browser ini.';
      pesanPembaca.hidden = false;
      console.error(error);
    }
  });
  document.addEventListener('fullscreenchange', () => {
    const layarPenuh = document.fullscreenElement === kontrolPembaca.parentElement;
    tombolModeLayarPenuh.textContent = layarPenuh ? 'Keluar Layar Penuh' : 'Layar Penuh';
    tombolModeLayarPenuh.setAttribute('aria-pressed', String(layarPenuh));
    if (halamanSedangDitampilkan) {
      perluRenderUlang = true;
    } else if (dokumenPdf) {
      mintaHalaman(halamanAktif);
    }
  });
  document.addEventListener('keydown', (event) => {
    if (!dokumenPdf || halamanSedangDitampilkan || event.target === nomorHalamanInput) return;
    if (event.key === 'ArrowLeft' && halamanAktif > 1) {
      event.preventDefault();
      mintaHalaman(halamanAktif - 1);
    } else if (event.key === 'ArrowRight' && halamanAktif < dokumenPdf.numPages) {
      event.preventDefault();
      mintaHalaman(halamanAktif + 1);
    }
  });

  import('https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.min.mjs')
    .then((pdfjsLib) => {
      pdfjsLib.GlobalWorkerOptions.workerSrc =
        'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.min.mjs';
      return pdfjsLib.getDocument({
        url: bukuBaca.fileBaca,
        wasmUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/wasm/'
      }).promise;
    })
    .then(async (dokumen) => {
      dokumenPdf = dokumen;
      nomorHalamanInput.max = String(dokumenPdf.numPages);
      jumlahHalaman.textContent = String(dokumenPdf.numPages);
      tombolModeLayarPenuh.disabled = false;
      kontrolPembaca.hidden = false;
      kanvasPembaca.hidden = false;
      pesanPembaca.hidden = true;
      await tampilkanHalaman(1);
    })
    .catch((error) => {
      tampilkanKesalahanPembaca('File e-book atau pembaca PDF tidak dapat dimuat. Periksa koneksi internet dan pastikan file tersedia.', error);
    });
}
