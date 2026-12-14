# Overview: Halaman Kurs `/kurs` (JPY → IDR)

Halaman kalkulator pengiriman uang Jepang → Indonesia untuk tempat link affiliate. Pengunjung mengisi nominal (¥10.000–¥2.000.000) dan langsung melihat rupiah yang **diterima** dari tiap provider, sudah dikurangi biaya, beserta rating App Store/Play Store.

- **Live:** https://our.scnainder.workers.dev/kurs
- **Rumus:** `diterima = (nominal − biaya) × kurs`
- **Detail cara per provider:** [`docs/kurs-playbook.md`](./kurs-playbook.md)

## Alur data

| Data | Sumber | Jadwal |
|---|---|---|
| Wise | API publik Wise Comparisons | tiap jam (GitHub Actions) |
| Remitly, Brastel, Smiles, City Express | Browser otomatis membaca situs resmi | tiap 6 jam (Actions) + tugas harian Claude 07:37 WIB |
| Rating aplikasi | iTunes Lookup + Play Store | harian |
| Tiap commit ke `main` | Cloudflare Workers deploy otomatis | - |

Hasil tersimpan di `public/rates.json`, `public/ratings.json`, `data/manual-rates.json`. Data manual kedaluwarsa 3 hari; kurs yang melenceng >15% dari kurs tengah ditolak.

## Status provider (14 Des 2026)

| Provider | Status |
|---|---|
| Wise | Otomatis (API) |
| Remitly, Brastel, Smiles | Otomatis (browser) |
| City Express | Adapter siap (aktif setelah PR digabung) |
| Instarem, SBI Remit | **Kurs otomatis hilang**: Wise API berhenti menampilkannya dan situs resminya (403) memblokir pembaca otomatis → tampil "Cek kurs" |
| Kyodai (Ria), Western Union, GME, Paysend, PayForex | Tidak bisa diotomatisasi (verifikasi bot/login/kalkulator tak mendukung) → "Cek kurs" |

Kami **tidak** menembus verifikasi bot atau login otomatis.

## Yang perlu Anda lakukan (pendapatan)

1. **Ganti link affiliate** di `data/providers.json` (field `affiliateUrl`): saat ini masih URL situs biasa, belum menghasilkan komisi. Daftar program affiliate: Wise, Remitly, Instarem, Brastel, dll.
2. Putuskan apakah `/kurs` ditautkan dari Beranda dan diindeks Google (traffic = pendapatan).
3. Opsional: isi kurs provider "Cek kurs" manual di `data/manual-rates.json` dari aplikasinya (format di playbook).

## Biaya & perawatan

- Skrip + GitHub Actions: gratis. Tugas harian Claude hanya perlu bekerja bila adapter rusak (situs berubah); perbaikan mengikuti playbook.
- Tambah provider: ikuti bagian "Menambah provider baru" di playbook.
