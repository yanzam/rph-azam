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
- Pelayar hanya menyimpan token sesi; selepas online diaktifkan, RPH, kelas, jadual, takwim dan tetapan disimpan melalui server. Status "Disimpan online" dipaparkan selepas server mengesahkan simpanan.
- Log masuk kali pertama pada peranti yang ada data lama: pilih **Pindah data lama ke server** jika server kosong. Jika server sudah mempunyai data, Tetapan → Import rekod lama peranti menggabungkan RPH yang belum wujud; jadual/tetapan server tidak ditimpa. Eksport dahulu sebelum import/padam salinan lama peranti. 
- Tiada simpanan RPH baharu secara local selepas cloud diaktifkan. Jika offline, perubahan kekal dalam memori sahaja: jangan tutup tab sebelum simpanan diakui, atau eksport sandaran untuk memulihkan kemudian.
- Sesi tamat selepas 7 hari atau apabila PIN ditukar. Login dilindungi sekatan lima percubaan gagal selama 15 minit. 
