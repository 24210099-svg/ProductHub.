
const API_PRODUK = "https://dummyjson.com/products?limit=0";
const API_KURS = "https://open.er-api.com/v6/latest/USD";

const hasil = document.getElementById("hasil");
const kolomCari = document.getElementById("cari");
const pilihKategori = document.getElementById("kategori");
const pilihUrut = document.getElementById("urut");

const totalProduk = document.getElementById("totalProduk");
const totalKategori = document.getElementById("totalKategori");
const jumlahProduk = document.getElementById("jumlahProduk");

let semuaProduk = [];
let kursUSDIDR = 0;
let namaTerjemahan = {};

const formatRupiah = new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0
});

const terjemahanKategori = {
  beauty: "Kecantikan",
  fragrances: "Parfum",
  furniture: "Perabotan",
  groceries: "Bahan Makanan",
  "home-decoration": "Dekorasi Rumah",
  "kitchen-accessories": "Peralatan Dapur",
  laptops: "Laptop",
  "mens-shirts": "Kemeja Pria",
  "mens-shoes": "Sepatu Pria",
  "mens-watches": "Jam Tangan Pria",
  "mobile-accessories": "Aksesori Ponsel",
  motorcycle: "Sepeda Motor",
  "skin-care": "Perawatan Kulit",
  smartphones: "Ponsel Pintar",
  "sports-accessories": "Peralatan Olahraga",
  sunglasses: "Kacamata Hitam",
  tablets: "Tablet",
  tops: "Atasan",
  vehicle: "Kendaraan",
  "womens-bags": "Tas Wanita",
  "womens-dresses": "Gaun Wanita",
  "womens-jewellery": "Perhiasan Wanita",
  "womens-shoes": "Sepatu Wanita",
  "womens-watches": "Jam Tangan Wanita"
};

function namaKategori(kategori) {
  return terjemahanKategori[kategori] || kategori;
}

// Menerjemahkan nama produk otomatis
async function terjemahkanNama(nama) {
  if (namaTerjemahan[nama]) {
    return namaTerjemahan[nama];
  }

  try {
    const url =
      "https://translate.googleapis.com/translate_a/single" +
      "?client=gtx&sl=en&tl=id&dt=t&q=" +
      encodeURIComponent(nama);

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error("Terjemahan gagal");
    }

    const data = await response.json();

    const hasilTerjemahan = data[0]
      .map(bagian => bagian[0])
      .join("");

    namaTerjemahan[nama] = hasilTerjemahan || nama;

    return namaTerjemahan[nama];

  } catch (error) {
    console.warn("Nama tetap menggunakan bahasa asli:", nama);
    namaTerjemahan[nama] = nama;
    return nama;
  }
}

// Menerjemahkan semua nama produk
async function terjemahkanSemuaProduk() {
  const namaUnik = [
    ...new Set(semuaProduk.map(produk => produk.title))
  ];

  let indeks = 0;
  let selesai = 0;

  async function pekerja() {
    while (indeks < namaUnik.length) {
      const nama = namaUnik[indeks];
      indeks++;

      await terjemahkanNama(nama);

      selesai++;
      jumlahProduk.textContent =
        `Menerjemahkan nama produk: ${selesai} dari ${namaUnik.length}`;

      // Beri jeda agar permintaan tidak terlalu cepat
      await new Promise(resolve => setTimeout(resolve, 150));
    }
  }

  // Maksimal 4 proses penerjemahan bersamaan
  await Promise.all([
    pekerja(),
    pekerja(),
    pekerja(),
    pekerja()
  ]);
}

// Mengambil produk dan kurs
async function ambilProduk() {
  hasil.textContent = "Sedang memuat produk...";
  jumlahProduk.textContent = "Menghubungkan ke sumber data...";

  try {
    const [kursResponse, produkResponse] = await Promise.all([
      fetch(API_KURS),
      fetch(API_PRODUK)
    ]);

    if (!kursResponse.ok || !produkResponse.ok) {
      throw new Error("Gagal menghubungkan ke API.");
    }

    const kursData = await kursResponse.json();
    const produkData = await produkResponse.json();

    if (!kursData.rates || !kursData.rates.IDR) {
      throw new Error("Kurs Rupiah tidak tersedia.");
    }

    kursUSDIDR = kursData.rates.IDR;
    semuaProduk = produkData.products || [];

    totalProduk.textContent = semuaProduk.length;

    const kategoriUnik = [
      ...new Set(semuaProduk.map(p => p.category))
    ];

    totalKategori.textContent = kategoriUnik.length;

    tampilkanKategori(kategoriUnik);

    hasil.textContent = "Sedang menerjemahkan nama produk...";

    await terjemahkanSemuaProduk();

    tampilkanProduk();

  } catch (error) {
    console.error(error);
    hasil.textContent = "Gagal memuat produk. Periksa koneksi internet.";
    jumlahProduk.textContent = error.message;
  }
}

// Menampilkan kategori
function tampilkanKategori(kategori) {
  pilihKategori.innerHTML =
    '<option value="">Semua Kategori</option>';

  kategori.forEach(nama => {
    const option = document.createElement("option");
    option.value = nama;
    option.textContent = namaKategori(nama);
    pilihKategori.appendChild(option);
  });
}

// Menampilkan produk
function tampilkanProduk() {
  const kata = kolomCari.value.toLowerCase();
  const kategori = pilihKategori.value;
  const urutan = pilihUrut.value;

  let daftar = semuaProduk.filter(produk => {
    const namaAsli = produk.title.toLowerCase();
    const namaIndonesia =
      (namaTerjemahan[produk.title] || produk.title).toLowerCase();

    const cocokNama =
      namaAsli.includes(kata) || namaIndonesia.includes(kata);

    const cocokKategori =
      kategori === "" || produk.category === kategori;

    return cocokNama && cocokKategori;
  });

  if (urutan === "murah") {
    daftar.sort((a, b) => a.price - b.price);
  }

  if (urutan === "mahal") {
    daftar.sort((a, b) => b.price - a.price);
  }

  if (urutan === "rating") {
    daftar.sort((a, b) => b.rating - a.rating);
  }

  jumlahProduk.textContent =
    `Menampilkan ${daftar.length} dari ${semuaProduk.length} produk`;

  if (daftar.length === 0) {
    hasil.textContent = "Produk tidak ditemukan.";
    return;
  }

  hasil.innerHTML = daftar.map(produk => {
    const hargaRupiah = produk.price * kursUSDIDR;
    const nama = namaTerjemahan[produk.title] || produk.title;

    return `
      <article class="product-card">
        <img
          src="${produk.thumbnail}"
          alt="${nama}"
          loading="lazy"
          onerror="this.onerror=null;this.src='https://placehold.co/300x200?text=Foto+Tidak+Tersedia'"
        >

        <div class="product-info">
          <h3>${nama}</h3>

          <p class="product-price">
            ${formatRupiah.format(hargaRupiah)}
          </p>

          <p class="product-rating">
            ⭐ ${produk.rating} / 5
          </p>

          <span class="product-category">
            ${namaKategori(produk.category)}
          </span>
        </div>
      </article>
    `;
  }).join("");
}

kolomCari.addEventListener("input", tampilkanProduk);
pilihKategori.addEventListener("change", tampilkanProduk);
pilihUrut.addEventListener("change", tampilkanProduk);

ambilProduk();
