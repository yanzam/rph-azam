# RPH Azam

Aplikasi RPH untuk Sains Tingkatan 1 dan 3, Matematik Tingkatan 1, Sejarah Tingkatan 2 dan Tatarakyat Tingkatan 2. Menggunakan jadual serta RPT MTAQ 2027 yang diberikan oleh pemilik.

## Penggunaan

1. Semak **Jadual Kelas** dan **Takwim 2027**.
2. Pilih minggu pada **Jana RPH**. Jana satu sesi, satu hari atau seminggu.
3. Buka draf, pilih SP mengikut SK, topik/subtopik atau minggu RPT. Pilihan SK/topik merangkumi seluruh RPT subjek. Pilih aktiviti daripada senarai atau taip sendiri, kemudian semak nombor SK/SP, aktiviti dan impak.
4. Pastikan semua teks muat, kemudian **Tandakan lengkap**.
5. Muat turun PDF atau pilih beberapa rekod untuk cetakan A4.

Petak cetakan **76 mm lebar × 56 mm tinggi termasuk kepala 4.3 mm**. Baki 51.7 mm dibahagi kepada 12 baris: 3 topik/SK, 4 objektif/SP, 3 aktiviti dan 2 impak. Lapan petak (2 × 4) muat pada setiap helaian A4. Cetak pada skala **100% / Actual size**, tanpa Fit to page. Label kategori di sebelah kiri buku tidak termasuk dalam petak tampalan. Tarikh dicetak di luar petak untuk pengecaman.

Ayat impak lalai: `__ daripada 31 pelajar dapat mencapai objektif pembelajaran.` Bilangan pelajar boleh diubah mengikut kelas.

## Data dan sandaran

Rekod, jadual dan tetapan disimpan pada backend Google Sheets peribadi RPH Azam, bukan GitHub. Selepas log masuk dan pemuatan pertama secara online, pengguna boleh bekerja offline dengan cache sementara dan jurnal perubahan IndexedDB. Aplikasi menghantar perubahan secara automatik apabila sambungan kembali semasa aplikasi dibuka atau dibuka semula. Status sambungan dipaparkan dalam petak kecil di sebelah kanan tajuk sambutan (Utama) atau tajuk halaman lain. Tekan petak untuk butiran. Konflik rekod antara peranti dimaklumkan supaya data tidak ditimpa secara senyap. Eksport/import JSON dalam **Tetapan** menyediakan sandaran tambahan.

Data kurikulum dalam `src/data/rpt.json` ditranskripsi secara automatik daripada empat DOCX asal; 48 baris bertarikh setiap subjek (44 minggu persekolahan dan empat minggu cuti penggal), 327 entri SP termasuk entri sambungan. Teks SP ialah **ringkasan dalam RPT**, bukan dakwaan petikan penuh DSKP. Kod gabungan seperti `1.2.7–1.2.8` dikekalkan. Bagi Sejarah, kod SK diperoleh daripada induk kod SP; nombor subtopik buku tidak dianggap kod SK dan tajuk SK rasmi tidak direka. Acara dalam `src/calendar.js` disemak dengan imej takwim YIK 2027. PMRU dan Percubaan PMRU ialah peperiksaan khusus Tingkatan 2 (19–22 Julai, 25–28 Julai, 13–15 September, 19–23 September); UBQ SMTQ serta peperiksaan calon lain kekal sebagai catatan. RPT Sejarah dan Tatarakyat menyusun semula topik yang bertembung dengan PMRU tanpa menghilangkan entri SK/SP.

RPT Tatarakyat daripada PDF yang diberikan pemilik diselaraskan mengikut hari mengajar sebenar dan takwim YIK 2027. RPT asal tidak mempunyai nombor SK/SP; kod rujukan dalaman dijelaskan sekali pada halaman RPT dan muka depan PDF, tanpa label (ruj.) berulang pada setiap SK/SP. Bab 1–6 selesai sebelum PPT, Bab 7–12 sebelum PAT. Ulang kaji dikhaskan pada sesi PdP terakhir sebelum UP1, PPT, UP2 serta PAT. Skop UP1/UP2 ialah bab yang telah diajar, kerana sukatan khusus ujian tidak diberi. Jadual rasmi 2027 menggantikan jadual sementara sekali sahaja, dengan 10 sesi (16 waktu), termasuk Tatarakyat kelas 2B Khamis 12:00–12:30 dan Public Speaking & Usrah kelas 2A Rabu 14:00–14:30 (jadual sahaja, tiada RPT). Rekod RPH dan bilangan pelajar sedia ada dikekalkan. Jika ditukar hari Ahad–Khamis, RPT diselaraskan semula mengikut hari tersebut.

Penjanaan memilih SP pertama sebagai cadangan draf; ia tidak mendakwa semua SP minggu itu telah diajar. Guru memilih SP mengikut kemajuan sebenar. Draf yang terlalu panjang tidak boleh ditandakan lengkap atau dicetak; tiada teks dipotong secara senyap dalam PDF.

## Pembangunan dan penerbitan

```sh
npm ci
npm test
npm run dev
npm run build
```

Binaan statik berada dalam `docs/`, dengan laluan relatif sesuai untuk `https://yanzam.github.io/rph-azam/`. Dalam GitHub Settings → Pages, pilih **Deploy from a branch → main → /docs**. Selepas perubahan, jalankan binaan semula dan commit `docs/` bersama sumber.

Untuk mengekstrak semula RPT, letakkan DOCX asal dalam folder `RPT MTAQ/` dan jalankan `python scripts/extract_rpt.py`. Dokumen asal, gambar rujukan, data ujian dan sandaran peribadi tidak diterbitkan.

Fon Noto Sans disertakan di bawah SIL Open Font License; lihat `public/fonts/OFL.txt`. Antara muka mengambil aliran kerja RPH Ustazah Azyan sebagai rujukan, dengan aplikasi cetakan tempatan yang berasingan.

## Pengurusan kelas

Menu **Jadual Kelas** membolehkan tambah, sunting nama/bilangan pelajar dan padam kelas. Nama yang ditukar dikemas kini dalam jadual; rekod RPH lama kekal. Kelas yang masih mempunyai sesi jadual perlu dikeluarkan daripada jadual sebelum dipadam. Pilihan kelas tersedia dalam borang jadual dan RPH. Tema turquoise menggunakan kad pastel dan butang bergradasi berpandukan gaya RPH Ustazah Azyan; format cetakan kekal.



Pilihan SP merentas minggu dikekalkan ketika menukar penapis, tanpa mengubah tarikh sesi. Aktiviti yang dipilih ditambah ke teks secara berurutan; set cadangan menggantikan teks aktiviti. Semua medan kekal boleh disunting. Menu di telefon mempunyai pautan utama dan menu Lagi untuk pengurusan. Pautan lama #classes terus membuka halaman gabungan.

## Takwim dan poster cuti

Takwim menyediakan pilihan semua acara, cuti bulan ini, peperiksaan dan cuti setahun. Butang **Poster** pada acara cuti membuka pratonton poster PNG (1080 × 1350, nisbah 4:5) dengan tarikh sebenar acara. Poster boleh dimuat turun tanpa perkhidmatan luar; butang kongsi disediakan pada pelayar/peranti yang menyokong perkongsian fail. Poster MTAQ menggunakan dua logo daripada bahan sekolah yang dibekalkan. Susunan **Jadual Kelas** memaparkan jadual dahulu dan senarai kelas selepasnya.

UI menggunakan Plus Jakarta Sans; poster turut menggunakan Fredoka, semuanya disertakan dengan lesen SIL Open Font License dalam `public/fonts/`. Format PDF kekal menggunakan Noto Sans.

### Rujukan RPT dan PDF

- RPT lima subjek memaparkan 44 minggu persekolahan dan empat minggu cuti penggal, ditapis kepada suatu minggu atau dicari mengikut SK, SP, tajuk atau minggu. Nombor paparan merujuk KPM Kumpulan A 2027 ([Kalendar akademik rasmi](https://www.moe.gov.my/kalendar-akademik-semasa)); 48 indeks baris bertarikh dan kandungan SK/SP asal kekal untuk keserasian rekod server. Cuti akademik penuh tidak bernombor; cuti perayaan tambahan dan peperiksaan tidak mengubah nombor minggu. Tarikh acara mengikut takwim YIK.
- Butang PDF membuka pratonton vektor A4 potret dengan muka depan MTAQ, pengesahan, jadual empat lajur, warna cuti/peperiksaan dan nombor halaman. Skop boleh ditukar dalam pratonton sebelum cetak atau muat turun. Susun atur diadaptasi daripada templat RPT MTAQ yang diberikan; halaman ditentukan oleh panjang kandungan semasa, bukan salinan PDF statik.
- Tatarakyat menggunakan RPT yang dijana mengikut hari jadual sebenar semasa, dengan kod rujukan dalaman yang dinyatakan pada muka depan.
- Pada telefon (lebar skrin sehingga 650 px), rekod RPH dipaparkan sebagai kad dengan status dan tindakan di bawah butiran. Tablet dan PC mengekalkan jadual.
- Header cetakan RPH menggunakan 8.2 pt secara lalai, menyesuaikan saiz untuk kelas yang panjang tanpa mengubah dimensi petak.
- Meneliti RPT atau mengeluarkan PDF tidak mengubah rekod RPH atau jadual. Butang Jana RPH pada minggu hanya menyediakan sesi bagi subjek dipilih.
- Petak butiran pengajaran menggunakan grid tanpa lebar minimum intrinsik, termasuk kawalan tarikh/masa WebKit, dan ruang mata pelajaran lebih lebar pada telefon.
