# RPH Azam — storan Google Sheets

Projek backend Azam berasingan sepenuhnya daripada RPH Ustazah Azyan. Jangan guna ID spreadsheet, URL web app, PIN atau projek Apps Script Azyan.

## Penyediaan pemilik
1. Buat projek Apps Script baharu bernama **Backend RPH Azam**. Tampal `Code.gs` dan simpan. 
2. Jalankan `sediakanPangkalanData` sekali sebagai pemilik. Benarkan akses Google Sheets supaya skrip boleh mencipta Sheet persendirian **RPH Azam - Pangkalan Data**. Ia tidak akan membuka atau mengubah Sheet Azyan.
3. Dalam Project Settings → Script Properties, ubah `PIN` kepada kata laluan pilihan yang kuat (jangan kongsi nilai ini dalam GitHub). Fungsi penyediaan menjana kata laluan rawak jika belum ditetapkan. Jangan ubah `SPREADSHEET_ID`, `ACTIVE`, atau `REVISION`.
4. Deploy → New deployment → Web app: Execute as **Me**, Who has access **Anyone**. Akses URL web app tidak sama dengan akses rekod: semua permintaan data mesti mempunyai token sah. Spreadsheet kekal persendirian. Salin URL `/exec` khusus Azam.
5. Buka URL untuk semak respons JSON `{"ok":true,"app":"rph-azam","version":1,"configured":true}`. Uji masuk, baca, simpan, log keluar sebelum penerbitan. 
6. Tetapkan URL deployment Azam dalam konfigurasi `src/cloud.js` atau `VITE_AZAM_API_URL` ketika build. `npm test`, `npm run build`. Hanya terbitkan frontend online ke main selepas server disahkan.

## Data dan migrasi
- Google Sheets menyimpan data dalam snapshot JSON berketul, bergilir antara Data_A dan Data_B. Jangan edit atau padam dua tab tersebut secara manual.
- Server menyimpan versi terakhir dan satu snapshot sebelumnya. Revision menghalang peranti lama menimpa kemas kini peranti lain.
- Google Sheets ialah storan utama. Pelayar menyimpan token sesi dan cache sementara dalam IndexedDB supaya pengguna yang telah log masuk boleh bekerja offline. Status sambungan server dipaparkan dalam petak kecil di sebelah kanan tajuk sambutan atau tajuk halaman lain. Tekan petak untuk melihat butiran penyegerakan dan tindakan pemulihan.
- Selepas log masuk, aplikasi terus membuka ruang kerja. Jika server kosong, data lama peranti yang sah digunakan secara automatik, atau tetapan asal jika tiada data. Jika server sudah mempunyai data, Tetapan → Import rekod lama peranti boleh menggabungkan rekod RPH tanpa menimpa jadual/tetapan server.
- Perubahan offline disimpan sementara dan dihantar automatik apabila sambungan kembali semasa aplikasi dibuka atau dibuka semula. Log masuk dan pemuatan pertama memerlukan internet. Jika rekod sama disunting serentak, konflik dimaklumkan dan perubahan belum dihantar boleh dieksport. Jangan kosongkan data laman sebelum penyegerakan selesai.
- Sesi tamat selepas 7 hari atau apabila PIN ditukar. Login dilindungi sekatan lima percubaan gagal selama 15 minit. 
