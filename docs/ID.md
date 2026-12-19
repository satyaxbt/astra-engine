# ASTRA Engine · Panduan Indonesia

[Mainkan di browser](https://satyaxbt.github.io/astra-engine/) · [Unduh contoh offline](https://github.com/satyaxbt/astra-engine/releases/latest/download/ASTRA-Examples.zip) · [English](../README.md)

Untuk langsung bermain, ekstrak ZIP contoh dan buka **index.html**. Tiga game bisa dijalankan tanpa memasang Node.js. Sunstep perlu WebGL 2.

## Membuat game sendiri

Pasang [Node.js 22 atau lebih baru](https://nodejs.org/). Buka terminal di folder tempat kamu menyimpan proyek.

~~~sh
git clone https://github.com/satyaxbt/astra-engine.git
cd astra-engine
node new.js arcade ../game-pertama
cd ../game-pertama
npm install
npm run dev
~~~

Tanpa Git, [unduh kode](https://github.com/satyaxbt/astra-engine/archive/refs/heads/main.zip), ekstrak, lalu jalankan mulai dari perintah `node new.js` di folder berisi file itu.

Buka [pratinjau](http://127.0.0.1:4173/). Edit **game.js**, simpan, lalu refresh. Untuk menghentikan server, tekan Ctrl+C. Generator hanya membuat folder baru. Ia menolak menimpa folder lama.

| Template | Cara bermain | Coba ubah |
| --- | --- | --- |
| puzzle | Ketuk petak atau gunakan panah dan Enter. Padamkan semua lampu. | Ubah urutan petak awal di reset. |
| arcade | Gunakan A/D, tombol panah, atau geser jari untuk menangkap bintang. | Ubah laju jatuh di update. |
| runner | Tekan spasi atau ketuk layar untuk melompat. | Ubah kecepatan rintangan dan tinggi lompatan. |

Ganti `arcade` di perintah pembuatan proyek sesuai template pilihanmu. **shared.js** menghubungkan input dan penyimpanan, **shell.html** mengatur tampilan, dan **src/** berisi salinan engine. Ganti ID game untuk memisahkan rekor antarproyek. Tekan R untuk mengulang.

## Ekspor

Jalankan `npm run build` di folder game. Buka **dist/index.html** dan tes tanpa internet. Bagikan file itu atau unggah isi **dist/** ke hosting statis. Aset yang dipanggil langsung lewat URL atau fetch tidak otomatis masuk ke HTML. Gunakan import seperti di [panduan aset](GUIDE.md).

Untuk mengembangkan engine, jalankan `npm ci`, lalu `npm run check` di folder utama ASTRA. Tes browser membutuhkan Google Chrome. Lihat [referensi API](API.md) untuk siklus scene, koordinat, waktu, dan penyimpanan.
