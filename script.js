// ===================================================================================
// 1. PENGAMBILAN ELEMEN HTML (DOM SELECTION)
// ===================================================================================
// Baris-baris ini digunakan untuk "menangkap" atau mendapatkan referensi ke elemen-elemen
// di file HTML Anda, sehingga kita bisa memanipulasinya (mengubah teks, style, dll) menggunakan JavaScript.

// Menangkap elemen input untuk memasukkan nama kota.
const cityInput = document.querySelector('.city-input');
// Menangkap tombol pencarian.
const searchBtn = document.querySelector('.search-btn');

// Menangkap elemen-elemen <section> yang berfungsi sebagai "halaman" atau tampilan.
const weatherInfoSection = document.querySelector('.weather-info'); // Tampilan utama info cuaca.
const notFoundSection = document.querySelector('.not-found');     // Tampilan saat kota tidak ditemukan.
const searchCitySection = document.querySelector('.search-city');   // Tampilan awal.

// Menangkap elemen-elemen spesifik di dalam section info cuaca untuk diisi data dari API.
const countryTxt = document.querySelector('.country-txt');             // Nama negara/kota.
const tempTxt = document.querySelector('.temp-txt');                 // Suhu.
const conditionTxt = document.querySelector('.condition-txt');           // Kondisi cuaca (e.g., "Clouds").
const humidityValuetxt = document.querySelector('.humidity-value-txt'); // Kelembapan.
const windValuetxt = document.querySelector('.wind-value-txt');         // Kecepatan angin.
const weatherSummaryImg = document.querySelector('.weather-summary-img'); // Gambar ikon cuaca.
const currentDateTxt = document.querySelector('.current-date-txt');     // Tanggal hari ini.
const forecastItemsContainer = document.querySelector('.forecast-items-container'); // Kontainer untuk prakiraan cuaca harian.

// ===================================================================================
// 2. KONFIGURASI DAN VARIABEL GLOBAL
// ===================================================================================
// Kunci API unik Anda dari OpenWeatherMap untuk mengakses data cuaca.
const apiKey = '42d222f1a6bbb3e62625cf0b149444f2';

// ===================================================================================
// 3. EVENT LISTENERS (PENDETEKSI AKSI PENGGUNA)
// ===================================================================================

// Menambahkan 'event listener' ke tombol pencarian. Fungsi di dalamnya akan berjalan saat tombol di-klik.
searchBtn.addEventListener('click', () => {
    // Mengecek apakah input tidak kosong. '.trim()' menghapus spasi di awal dan akhir.
    if (cityInput.value.trim() !== '') {
        updateWeatherInfo(cityInput.value); // Memanggil fungsi utama untuk mendapatkan dan menampilkan data cuaca.
        cityInput.value = ''; // Mengosongkan kembali field input setelah pencarian.
        cityInput.blur(); // Menghilangkan fokus dari field input.
    }
});

// Menambahkan 'event listener' ke field input. Fungsi di dalamnya akan berjalan saat sebuah tombol keyboard ditekan.
cityInput.addEventListener('keydown', (event) => {
    // Mengecek apakah tombol yang ditekan adalah 'Enter' dan input tidak kosong.
    if (event.key === 'Enter' && cityInput.value.trim() !== '') {
        updateWeatherInfo(cityInput.value);
        cityInput.value = '';
        cityInput.blur();
    }
});

// ===================================================================================
// 4. FUNGSI-FUNGSI UTAMA
// ===================================================================================

/**
 * Mengambil data dari API OpenWeatherMap secara asynchronous.
 * @param {string} endPoint - Tipe data yang diminta ('weather' atau 'forecast').
 * @param {string} city - Nama kota yang ingin dicari.
 * @returns {Promise<Object>} - Data cuaca dalam format JSON.
 */
async function getFetchData(endPoint, city) {
    // Membangun URL API lengkap dengan endpoint, nama kota, API key, dan satuan metrik.
    const apiURL = `https://api.openweathermap.org/data/2.5/${endPoint}?q=${city}&appid=${apiKey}&units=metric`;

    // Menggunakan 'fetch' untuk mengirim permintaan ke URL API dan 'await' untuk menunggu respons.
    const response = await fetch(apiURL);
    // Mengubah respons dari format mentah menjadi format JSON yang mudah dibaca JavaScript.
    return response.json();
}

/**
 * Fungsi utama untuk mengupdate seluruh informasi cuaca di UI.
 * @param {string} city - Nama kota yang cuacanya akan ditampilkan.
 */
async function updateWeatherInfo(city) {
    // Memanggil fungsi getFetchData untuk mendapatkan data cuaca saat ini.
    const weatherData = await getFetchData('weather', city);

    // Penanganan error: Jika API mengembalikan kode selain 200 (misal: 404 Not Found),
    // artinya kota tidak ditemukan.
    if (weatherData.cod != 200) {
        showDisplaySection(notFoundSection); // Tampilkan section "not found".
        return; // Hentikan eksekusi fungsi ini lebih lanjut.
    }
    
    // Menggunakan "Object Destructuring" untuk mengekstrak data yang kita butuhkan dari objek 'weatherData'
    // agar kode lebih rapi dan mudah dibaca.
    const {
        name: country,
        main: { temp, humidity },
        weather: [{ id, main }],
        wind: { speed }
    } = weatherData;

    // Mengisi elemen-elemen di UI dengan data yang sudah diekstrak.
    countryTxt.textContent = country;
    tempTxt.textContent = Math.round(temp) + ' °C';
    conditionTxt.textContent = main;
    humidityValuetxt.textContent = humidity + '%';
    windValuetxt.textContent = speed + ' M/s';
    currentDateTxt.textContent = getCurrentDate();
    weatherSummaryImg.src = `assets/weather/${getWeatherIcon(id)}`;

    // Setelah data cuaca saat ini berhasil diupdate, panggil fungsi untuk update prakiraan cuaca.
    await updateForecastInfo(city);
    // Terakhir, tampilkan section utama yang berisi informasi cuaca.
    showDisplaySection(weatherInfoSection); 
}

/**
 * Mengupdate informasi prakiraan cuaca untuk 4 hari ke depan.
 * @param {string} city - Nama kota.
 */
async function updateForecastInfo(city) {
    // Mengambil data prakiraan cuaca (untuk 5 hari ke depan setiap 3 jam).
    const forecastData = await getFetchData('forecast', city);

    // Kita hanya ingin menampilkan prakiraan cuaca sekali sehari, kita pilih data pada jam 12 siang.
    const timeTaken = '12:00:00';
    // Kita juga tidak ingin menampilkan prakiraan untuk hari ini.
    const todayDate = new Date().toISOString().split('T')[0];

    forecastItemsContainer.innerHTML = ''; // Kosongkan kontainer prakiraan sebelum diisi data baru.
    
    // Looping melalui semua data prakiraan yang didapat dari API.
    forecastData.list.forEach(forecastWeather => {
        // Filter: Hanya ambil data yang jamnya adalah 12:00:00 DAN bukan untuk hari ini.
        if (forecastWeather.dt_txt.includes(timeTaken) && !forecastWeather.dt_txt.includes(todayDate)) {
            updateForecastItems(forecastWeather); // Panggil fungsi untuk membuat dan menampilkan setiap item prakiraan.
        }
    });
}

/**
 * Membuat dan menambahkan satu elemen HTML untuk item prakiraan cuaca.
 * @param {Object} weatherData - Objek data untuk satu item prakiraan cuaca.
 */
function updateForecastItems(weatherData) {
    // Destructuring data yang diperlukan dari objek 'weatherData'.
    const {
        dt_txt: date,
        weather: [{ id }],
        main: { temp }
    } = weatherData;

    // Memformat tanggal dari data prakiraan menjadi lebih singkat (e.g., "25 Sep").
    const dateTaken = new Date(date);
    const dateOption = { day: '2-digit', month: 'short' };
    const dateResult = dateTaken.toLocaleDateString('en-US', dateOption);

    // Membuat string HTML untuk satu item prakiraan menggunakan "Template Literal" (backticks ``).
    const forecastItem = `
        <div class="forecast-item">
            <h5 class="forecast-item-date regular-txt">${dateResult}</h5>
            <img src="assets/weather/${getWeatherIcon(id)}" class="forecast-item-img">
            <h5 class="forecast-item-temp">${Math.round(temp)} °C</h5>
        </div>
    `;

    // Menambahkan string HTML tersebut ke dalam kontainer prakiraan.
    // 'beforeend' berarti item baru ditambahkan di akhir kontainer.
    forecastItemsContainer.insertAdjacentHTML('beforeend', forecastItem);
}

// ===================================================================================
// 5. FUNGSI-FUNGSI PEMBANTU (HELPER FUNCTIONS)
// ===================================================================================

/**
 * Menentukan nama file ikon cuaca berdasarkan ID kondisi dari API.
 * @param {number} id - ID kondisi cuaca dari API.
 * @returns {string} - Nama file gambar SVG ikon cuaca.
 */
function getWeatherIcon(id) {
    if (id <= 232) return 'thunderstorm.svg'; // ID 200-232: Badai Petir
    if (id <= 321) return 'drizzle.svg';      // ID 300-321: Gerimis
    if (id <= 531) return 'rain.svg';         // ID 500-531: Hujan
    if (id <= 622) return 'snow.svg';         // ID 600-622: Salju
    if (id <= 781) return 'atmosphere.svg';   // ID 701-781: Kabut, Asap, dll.
    if (id === 800) return 'clear.svg';        // ID 800: Langit Cerah
    else return 'clouds.svg';                 // ID 801-804: Berawan
}

/**
 * Mendapatkan dan memformat tanggal saat ini.
 * @returns {string} - Tanggal yang sudah diformat (e.g., "Wednesday, 24 Sep").
 */
function getCurrentDate() {
    const currentDate = new Date();
    // Opsi untuk memformat tanggal (nama hari, tanggal angka, nama bulan singkat).
    const options = { weekday: 'long', day: '2-digit', month: 'short' };
    return currentDate.toLocaleDateString('en-GB', options);
}

/**
 * Mengatur section mana yang akan ditampilkan dan menyembunyikan yang lain.
 * @param {HTMLElement} section - Elemen section yang ingin ditampilkan.
 */
function showDisplaySection(section) {
    // Pertama, sembunyikan semua section terlebih dahulu.
    [weatherInfoSection, searchCitySection, notFoundSection]
        .forEach(sec => sec.style.display = 'none');
    // Kemudian, tampilkan section yang diinginkan dengan mengubah properti CSS display menjadi 'flex'.
    section.style.display = 'flex';
}