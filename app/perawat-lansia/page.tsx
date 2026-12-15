'use client'

import Link from 'next/link'
import { trackAndOpenRegistration } from '@/lib/registrationLink'

declare global {
  interface Window {
    fbq: (...args: any[]) => void
  }
}

export default function PerawatLansia() {
  const handleCTAClick = (e: React.MouseEvent) => {
    e.preventDefault()
    trackAndOpenRegistration()
  }

  return (
    <>
      <div className="bg-blue-800 py-3">
        <div className="container mx-auto px-4">
          <Link href="/" className="inline-flex items-center text-blue-100 hover:text-white text-sm transition">
            ← Kembali ke Pilihan Bidang
          </Link>
        </div>
      </div>

      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-blue-600 to-blue-800 text-white py-24 md:py-32">
        <div className="container mx-auto px-4">
          <div className="max-w-3xl">
            <div className="inline-block mb-6 px-4 py-2 bg-blue-400 rounded-full text-sm font-semibold">
              🎓 BATCH 8 - Mulai 12 Februari 2027
            </div>

            <h1 className="text-5xl md:text-7xl font-bold mb-6 leading-tight">
              Wujudkan Impian Bekerja di Jepang
            </h1>

            <p className="text-xl md:text-2xl mb-8 text-blue-100">
              Program Zero Based KAIGO (Perawat Lansia) - 100% Gratis Pelatihan, Asrama, Visa & Tiket Pesawat
            </p>

            <div className="grid grid-cols-3 gap-6 mt-16">
              <div className="text-center">
                <div className="text-4xl font-bold mb-2">12 FEB</div>
                <p className="text-blue-100 text-sm md:text-base">Mulai Pelatihan</p>
              </div>
              <div className="text-center">
                <div className="text-4xl font-bold mb-2">10 Bulan</div>
                <p className="text-blue-100 text-sm md:text-base">Durasi</p>
              </div>
              <div className="text-center">
                <div className="text-4xl font-bold mb-2">Rp 0</div>
                <p className="text-blue-100 text-sm md:text-base">Biaya Daftar</p>
              </div>
            </div>
            <img
            src="https://cdn.scalev.com/uploads/1794465972/-og6YVWP1iNJoCvHK2N0hQ/1794465972849-IMG_0248.jpeg"
            alt="Grand Opening OUR Blooming Academy"
            width={543}
            height={245}
            className="mt-12 w-full max-w-2xl rounded-xl shadow-xl border-4 border-white/30"
          />
          </div>
        </div>
      </section>

      {/* Alumni berangkat ke Jepang */}
      <section className="py-16 bg-white">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl md:text-3xl font-bold text-center mb-8 text-blue-700">Siswa OUR yang Sudah Berangkat ke Jepang</h2>
          <img
            src="https://cdn.scalev.com/uploads/1794465965/Z4KRUYg9m-JTMPjviTyD9A/1794465964963-IMG_0247.jpeg"
            alt="731 siswa OUR sudah sampai di Jepang"
            width={1920}
            height={1433}
            loading="lazy"
            className="mx-auto w-full max-w-3xl rounded-xl shadow-xl"
          />
        </div>
      </section>

      {/* Tentang OUR Section */}
      <section className="py-20 bg-cyan-50">
        <div className="container mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-12">Tentang OUR</h2>
          <div className="max-w-4xl mx-auto bg-white p-10 rounded-lg shadow-lg border-l-4 border-cyan-600 mb-12">
            <h3 className="text-2xl font-bold text-cyan-600 mb-4">Arti OUR (Onodera User Run)</h3>
            <p className="text-lg text-gray-800 mb-6 leading-relaxed">
              <span className="font-bold text-cyan-600">OUR = Kami, Keluarga</span> - Merepresentasikan sikap kami dalam menjalankan bisnis dengan perasaan yang sama seperti keluarga terhadap peserta program, perusahaan penerima, dan fasilitas penerima di Jepang.
            </p>
            <p className="text-lg text-gray-800 leading-relaxed">
              Kami membina SDM asing berbakat dari seluruh dunia dan mendukung mereka untuk berperan aktif di Jepang. <span className="font-bold">Impian kami adalah berkontribusi demi kebahagiaan semua orang.</span>
            </p>
          </div>

          {/* 5 Konsep SDM */}
          <h3 className="text-2xl font-bold text-center mb-8">5 Konsep SDM yang Kami Harapkan</h3>
          <div className="max-w-5xl mx-auto grid md:grid-cols-5 gap-4">
            {[
              { num: '❶', text: 'Tidak berhenti bekerja 5 tahun' },
              { num: '❷', text: 'Serius dalam pekerjaan' },
              { num: '❸', text: 'Mampu berbahasa Jepang' },
              { num: '❹', text: 'Pendidikan profesional' },
              { num: '❺', text: 'Berambisi & mimpi besar' }
            ].map((item, i) => (
              <div key={i} className="bg-purple-50 p-6 rounded-lg border-t-4 border-purple-600 text-center">
                <div className="text-4xl font-bold mb-2">{item.num}</div>
                <p className="text-gray-800 font-semibold text-sm">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Mengapa Kaigo Diminati Section */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-4">Mengapa Kaigo Diminati?</h2>
          <p className="text-center text-gray-600 mb-16 max-w-2xl mx-auto">
            Kaigo (Perawatan Lansia) adalah bidang pekerjaan yang paling diminati oleh orang Indonesia karena peluang finansial dan karir yang luar biasa
          </p>

          <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-6">
            {[
              {
                icon: '💰',
                title: 'Gaji Setara Orang Jepang',
                desc: 'Menerima upah yang sama dengan pekerja Jepang, bukan diskriminasi gaji. Kesempatan finansial yang adil untuk semua.'
              },
              {
                icon: '🎁',
                title: 'Bonus Berlimpah',
                desc: 'Bonus tahunan 1-4 kali gaji pokok. Benefit yang jauh lebih besar dibanding bidang kerja lainnya di Jepang.'
              },
              {
                icon: '📈',
                title: 'Karir Jangka Panjang',
                desc: 'Dengan sertifikasi profesional, status Anda setara orang Jepang. Peluang bekerja dan tinggal di Jepang hingga lama.'
              }
            ].map((item, idx) => (
              <div key={idx} className="bg-white p-8 rounded-lg shadow-lg border-t-4 border-blue-700 hover:shadow-xl transition">
                <div className="text-5xl mb-4 text-center">{item.icon}</div>
                <h3 className="text-xl font-bold text-gray-800 mb-3 text-center">{item.title}</h3>
                <p className="text-gray-700 text-center leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Section */}
      <section className="py-20 bg-green-50">
        <div className="container mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-16">🎉 Yang GRATIS dari OUR</h2>
          <div className="max-w-5xl mx-auto grid md:grid-cols-4 gap-6">
            {[
              { icon: '🎓', title: 'Pelatihan Bahasa', desc: '6 bulan gratis' },
              { icon: '🏥', title: 'Pelatihan Kaigo', desc: 'Gratis 100%' },
              { icon: '🏠', title: 'Asrama', desc: 'Gratis (perempuan)' },
              { icon: '✈️', title: 'Tiket Pesawat', desc: 'Gratis ke Jepang' },
              { icon: '📋', title: 'Visa', desc: 'Tokutei Ginou gratis' },
              { icon: '🤝', title: 'Wawancara', desc: 'Persiapan gratis' },
              { icon: '📚', title: 'Pra-Berangkat', desc: 'Program gratis' },
              { icon: '👨‍💼', title: 'Dukungan 5 Tahun', desc: 'Gratis berkelanjutan' }
            ].map((benefit, idx) => (
              <div key={idx} className="bg-white p-6 rounded-lg shadow-lg border-l-4 border-green-600 text-center">
                <div className="text-4xl mb-3">{benefit.icon}</div>
                <h3 className="font-bold text-gray-800 mb-2">{benefit.title}</h3>
                <p className="text-sm text-gray-600">{benefit.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Program Details */}
      <section className="py-20">
        <div className="container mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-16">Program Pelatihan</h2>
          <div className="max-w-4xl mx-auto space-y-8">
            <div className="bg-blue-50 p-8 rounded-lg border-l-4 border-blue-600">
              <h3 className="text-2xl font-bold text-blue-600 mb-4">📚 Pendidikan Dasar (6 bulan)</h3>
              <div className="grid md:grid-cols-2 gap-6">
                <div>
                  <p className="font-bold text-gray-700 mb-3">Bahasa Jepang (538 jam)</p>
                  <ul className="text-sm text-gray-700 space-y-1">
                    <li>✓ Hiragana & Katakana</li>
                    <li>✓ Level JLPT N5-N4</li>
                    <li>✓ Percakapan profesional</li>
                  </ul>
                </div>
                <div>
                  <p className="font-bold text-gray-700 mb-3">Perawatan Lansia (163 jam)</p>
                  <ul className="text-sm text-gray-700 space-y-1">
                    <li>✓ Dasar keperawatan</li>
                    <li>✓ Mekanisme fisik & mental</li>
                    <li>✓ Keterampilan komunikasi</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="bg-green-50 p-8 rounded-lg border-l-4 border-green-600">
              <h3 className="text-2xl font-bold text-green-600 mb-4">✈️ Pra-Berangkat (1 bulan)</h3>
              <p className="text-gray-700 mb-4">Setelah mendapat penawaran kerja dari Jepang</p>
              <ul className="grid md:grid-cols-2 gap-3 text-sm text-gray-700">
                <li>✓ Review bahasa Jepang</li>
                <li>✓ Perbedaan budaya Jepang</li>
                <li>✓ Pelatihan layanan</li>
                <li>✓ Pengelolaan keuangan</li>
                <li>✓ Pencegahan kejahatan</li>
                <li>✓ Pemahaman kebhinekaan</li>
              </ul>
            </div>

            <div className="bg-purple-50 p-8 rounded-lg border-l-4 border-purple-600">
              <h3 className="text-2xl font-bold text-purple-600 mb-4">👨‍💼 Dukungan Setelah Bekerja (5 tahun)</h3>
              <p className="text-gray-700 text-sm">
                Level 1-5 sesuai pengalaman • JLPT N3 & N2 • Ujian nasional perawat lansia • Adaptasi budaya berkelanjutan
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Tingkat Kelulusan */}
      <section className="py-20 bg-gradient-to-br from-green-600 to-green-800 text-white">
        <div className="container mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-16">Tingkat Kesuksesan OUR</h2>
          <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-8 text-center">
            <div className="bg-white/20 p-8 rounded-lg backdrop-blur">
              <p className="text-6xl font-bold mb-2">93.3%</p>
              <p className="text-xl font-semibold">Kelulusan Ujian Bahasa Jepang</p>
              <p className="text-green-100 text-sm mt-2">(Rata-rata umum: 68.6%)</p>
            </div>
            <div className="bg-white/20 p-8 rounded-lg backdrop-blur">
              <p className="text-6xl font-bold mb-2">96.9%</p>
              <p className="text-xl font-semibold">Kelulusan Ujian Keterampilan</p>
              <p className="text-green-100 text-sm mt-2">(Rata-rata umum: 77.5%)</p>
            </div>
          </div>
          <p className="text-center text-green-100 mt-12">
            📊 Total 9,357+ siswa | 7,512+ lulus SSW | 5,077+ bekerja di Jepang
          </p>
        </div>
      </section>

      {/* Biaya Section */}
      <section className="py-20" id="costs">
        <div className="container mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-16">Biaya yang Perlu Disiapkan</h2>

          {/* Selama Pelatihan */}
          <div className="max-w-4xl mx-auto mb-12">
            <h3 className="text-2xl font-bold mb-6 text-center">Selama Pelatihan (6 Bulan)</h3>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-indigo-50 p-6 rounded-lg border-l-4 border-indigo-600">
                <p className="font-bold text-indigo-600 mb-3">📚 Buku Pembelajaran</p>
                <ul className="text-sm text-gray-700 space-y-1">
                  <li>• Level N5 (3 buku): Rp 380.000</li>
                  <li>• Level N4 (5 buku): Rp 370.000</li>
                  <li>• Kaigo (2 buku): Rp 220.000</li>
                  <li>• Latihan & Percakapan: Rp 123.000</li>
                </ul>
              </div>
              <div className="bg-indigo-50 p-6 rounded-lg border-l-4 border-indigo-600">
                <p className="font-bold text-indigo-600 mb-3">💉 Medical Check Up</p>
                <p className="text-sm text-gray-700 mb-3">Rp 800.000 - Rp 1.200.000</p>
                <p className="font-bold text-indigo-600 mb-3">📝 Biaya Ujian</p>
                <ul className="text-sm text-gray-700 space-y-1">
                  <li>• JFT-Basic: Rp 550.000</li>
                  <li>• JLPT N4: Rp 180.000</li>
                  <li>• Ujian SSW: Rp 220.000</li>
                </ul>
              </div>
            </div>
            <div className="bg-yellow-50 p-4 rounded mt-4 border-l-4 border-yellow-600 text-sm text-gray-700">
              💡 <span className="font-bold">Biaya Hidup:</span> Fleksibel tergantung kebutuhan (makan, transport, dll)
            </div>
          </div>

          {/* Setelah Interview */}
          <div className="max-w-4xl mx-auto">
            <h3 className="text-2xl font-bold mb-6 text-center">Setelah Lulus Interview User Jepang</h3>
            <div className="grid md:grid-cols-2 gap-6">
              <div className="bg-orange-50 p-6 rounded-lg border-l-4 border-orange-600">
                <p className="font-bold text-orange-600 mb-3">💉 Medical Check Up</p>
                <p className="text-sm text-gray-700 mb-4">Rp 800.000 - Rp 1.200.000</p>
                <p className="font-bold text-orange-600 mb-3">🏥 Asuransi & Psikotest</p>
                <ul className="text-sm text-gray-700 space-y-1">
                  <li>• BPJS: Rp 189.000</li>
                  <li>• Psikotest: ± Rp 300.000</li>
                </ul>
              </div>
              <div className="bg-orange-50 p-6 rounded-lg border-l-4 border-orange-600">
                <p className="font-bold text-orange-600 mb-3">📕 Paspor</p>
                <ul className="text-sm text-gray-700 space-y-1 mb-4">
                  <li>• Biasa: Rp 350.000</li>
                  <li>• E-Paspor: Rp 650.000</li>
                </ul>
                <p className="font-bold text-orange-600 mb-3">🏘️ Biaya Hidup Jepang</p>
                <p className="text-sm text-gray-700">Minimal Rp 10.000.000 untuk 1 bulan pertama</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Syarat & Ketentuan Section */}
      <section className="py-20 bg-red-50" id="requirements">
        <div className="container mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-16">⭐ Syarat & Ketentuan (PALING PENTING)</h2>
          <div className="max-w-4xl mx-auto space-y-6">
            {[
              { cat: 'Umum', items: ['Diutamakan Perempuan', 'Usia 17-28 tahun (wajib genap 18 tahun)'] },
              { cat: 'Pendidikan', items: ['Minimal SMA/SMK/sederajat', 'Ijazah asli tidak ditahan/hilang'] },
              { cat: 'Status', items: ['TIDAK boleh sedang bekerja', 'TIDAK boleh memiliki status pendidikan aktif (kuliah, sekolah, online, cuti akademik)'] },
              { cat: 'Kesehatan', items: ['Sehat jasmani & rohani', 'TIDAK memiliki tato', 'TIDAK buta warna total/parsial'] },
              { cat: 'Komitmen', items: ['Diizinkan orang tua/wali (tertulis)', 'Bersedia pelatihan 10 bulan atau lebih'] }
            ].map((section, idx) => (
              <div key={idx} className="bg-white p-6 rounded-lg border-l-4 border-red-600 shadow">
                <h3 className="text-lg font-bold text-red-600 mb-3">{section.cat}</h3>
                <ul className="space-y-2">
                  {section.items.map((item, i) => (
                    <li key={i} className="text-gray-700 flex items-start gap-3">
                      <span className="text-red-600 font-bold text-lg">✓</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Warning Box */}
          <div className="max-w-4xl mx-auto mt-8 bg-yellow-50 border-l-4 border-yellow-600 p-6 rounded">
            <p className="font-bold text-yellow-600 mb-3">⚠️ Perhatian Khusus:</p>
            <ul className="text-sm text-gray-800 space-y-2">
              <li>• <span className="font-bold">Status Pendidikan:</span> Tidak boleh aktif mengikuti apapun (termasuk cuti akademik)</li>
              <li>• <span className="font-bold">Tato:</span> Ditegaskan &quot;tidak memiliki tato&quot; tanpa terkecuali (budaya Jepang ketat)</li>
              <li>• <span className="font-bold">Buta Warna:</span> Perawatan lansia perlu perhatian detail, tidak diperbolehkan</li>
              <li>• <span className="font-bold">Izin Orang Tua:</span> Wajib tertulis - Anda akan bekerja jauh di Jepang</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Tempat Kerja Kaigo Section */}
      <section className="py-20 bg-blue-50">
        <div className="container mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-4">Tempat Kerja Kaigo</h2>
          <p className="text-center text-gray-600 mb-16 max-w-2xl mx-auto">
            Perawat lansia tidak hanya bekerja di panti jompo. Onodera User Run menawarkan berbagai pilihan tempat kerja di Jepang.
          </p>

          <div className="max-w-4xl mx-auto grid md:grid-cols-2 gap-8">
            {[
              {
                icon: '🏢',
                title: 'Panti Jompo (Care Facility)',
                desc: 'Fasilitas perawatan lansia khusus dengan berbagai tingkat layanan. Lingkungan kerja yang terstruktur dengan pasien dalam jumlah tertentu.'
              },
              {
                icon: '🏥',
                title: 'Rumah Sakit',
                desc: 'Departemen perawatan lansia di rumah sakit modern. Kesempatan bekerja dengan tim medis profesional dan peralatan canggih.'
              }
            ].map((item, idx) => (
              <div key={idx} className="bg-white p-8 rounded-lg shadow-lg border-l-4 border-blue-700">
                <div className="text-5xl mb-4">{item.icon}</div>
                <h3 className="text-2xl font-bold text-gray-800 mb-3">{item.title}</h3>
                <p className="text-gray-700 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="max-w-2xl mx-auto mt-12 bg-white p-6 rounded-lg border-l-4 border-blue-700 shadow">
            <p className="text-gray-800 text-center">
              <span className="font-bold text-blue-700">💡 Tip:</span> Anda dapat memilih jenis tempat kerja sesuai preferensi Anda saat proses pencocokan dengan employer Jepang di Onodera User Run.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4">
          <h2 className="text-4xl font-bold text-center mb-16">Pertanyaan yang Sering Diajukan</h2>
          <div className="max-w-4xl mx-auto space-y-6">
            {[
              {
                q: 'Apakah ada biaya yang dikeluarkan lagi selain diatas?',
                a: 'TIDAK ADA. Biaya tersebut dibayarkan langsung ke lembaga bersangkutan. BUKAN DIBAYARKAN KE OUR BLOOMING ACADEMY.'
              },
              {
                q: 'Apakah ada dana talang?',
                a: 'TIDAK ADA. Program kami menekankan biaya pelatihan dan pendidikan GRATIS.'
              },
              {
                q: 'Setelah sampai di Jepang apakah dibantu?',
                a: 'PASTI, dibantu sampai 5 tahun oleh Onodera User Run Co., Ltd Jepang. Dari jemput di bandara, mengurus tempat tinggal, dan support apabila terjadi masalah pekerjaan. Jangan khawatir, akan di-support oleh Staff Indonesia.'
              },
              {
                q: 'Apakah ada Asrama laki-laki?',
                a: 'Tidak ada. Asrama hanya untuk perempuan domisili luar Medan.'
              }
            ].map((faq, idx) => (
              <div key={idx} className="bg-white p-6 rounded-lg border-l-4 border-blue-600 shadow">
                <h3 className="font-bold text-lg text-gray-800 mb-3">Q: {faq.q}</h3>
                <p className="text-gray-700 pl-4 border-l-4 border-blue-100">{faq.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-20 bg-gradient-to-br from-blue-600 to-blue-800 text-white">
        <div className="container mx-auto px-4 text-center">
          <h2 className="text-3xl md:text-5xl font-bold mb-6">
            Siap Wujudkan Impianmu?
          </h2>
          <p className="text-xl mb-8 text-blue-100 max-w-2xl mx-auto">
            Jangan tunda lagi! Pendaftaran Batch 8 terbuka sekarang. Ribuan alumni OUR sudah sukses bekerja di Jepang.
          </p>
          <a
            href="https://docs.google.com/forms/d/e/1FAIpQLScJ-5nf2SwVLTWXwoysDFwEl81cNi-MbaI2PasTLT-mWlJBIw/viewform"
            target="_blank"
            onClick={handleCTAClick}
            className="inline-block px-12 py-5 bg-yellow-400 text-blue-900 font-bold rounded-lg hover:bg-yellow-300 transition text-xl cursor-pointer"
          >
            ✨ DAFTAR SEKARANG ✨
          </a>
          <p className="text-blue-100 mt-8 text-sm">Investasi terbaik untuk masa depanmu!</p>
        </div>
      </section>
    </>
  )
}
