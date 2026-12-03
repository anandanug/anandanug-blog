---
title: 'Experiment 001: Confidence Score 98, Tapi AI-nya Salah'
viewId: experiment-001-confidence-score-98-tapi-ai-nya-salah
seoTitle: 'Confidence Score 98, Tapi AI-nya Salah'
description: 'Confidence score LLM 98 tapi jawabannya salah. Catatan gue bikin AI customer service yang lempar tiket ke manusia kalau skornya di bawah 90, dan kenapa gagal.'
pubDate: '2026-11-28'
tags:
  - AI
  - Engineering
---

Gue lagi bikin proyek kecil-kecilan, yaitu sistem AI buat sortir tiket CS.

Alasannya sederhana. Gue kasihan lihat tim CS yang harus lembur karena kebanyakan tiket masuk.

Aturan awalnya cukup simpel. Kalau confidence score AI di bawah 90, tiket dioper ke manusia.

Tapi setelah diuji, ada 16 dari 30 tiket ambigu yang justru lolos tanpa pengecekan manusia.

Salah satunya tiket korban penipuan OTP.

Buat gue, ini bahaya.

Kalau lo lagi bikin chatbot atau AI agent yang bisa mengambil keputusan sendiri, eksperimen ini mungkin relevan. Gue bakal share apa yang gue temukan dan bagaimana gue berhasil nurunin jumlah tiket ambigu yang lolos dari 16 jadi 1.

## Kenapa Gue Pakai Confidence Score?

![Kartu tiket CS di samping meteran confidence score](./_assets/exp001-confidence-score.jpg)

Karena ini cara paling gampang buat mulai. Modelnya pakai OpenAI, dan gue penasaran, kalau keputusan eskalasi ke manusia cuma berdasarkan confidence score, seberapa banyak tiket yang sebenarnya berisiko bakal lolos?

Gue mulai dengan 60 tiket simulasi.

Belum pakai tiket asli. Kategorinya juga gue validasi sendiri sebelum eksperimen dimulai.

- 30 tiket jelas, masing-masing cuma punya satu kategori.
- 30 tiket ambigu, bisa masuk ke lebih dari satu kategori.

Contohnya, pelanggan bilang kurir meminta pembayaran COD, padahal pesanannya sudah dibayar. Ini masuk kategori refund atau pengiriman?

Setiap tiket gue uji sebanyak 5 kali.

Hipotesis awal gue adalah lebih dari 75% tiket ambigu bakal mendapatkan confidence score di atas 90.

## Hasil Eksperimen

![Grid 60 tiket, sebagian tiket ambigu lolos](./_assets/exp001-hasil-eksperimen.jpg)

Uji coba pertama gue lakukan ke 10 tiket, yaitu 5 jelas dan 5 ambigu.

Semua tiket ambigu mendapatkan confidence score 90 ke atas. Gue mulai berpikir kalau hipotesis gue benar.

Tapi ketika gue lanjutkan ke 60 tiket, hasilnya berbeda.

16 dari 30 tiket ambigu mendapatkan confidence score 90 ke atas. Sekitar setengahnya.

Hipotesis gue ternyata terlalu optimistis.

Masalahnya bukan sekadar angka. Ke-16 tiket ini akan diproses tanpa pengecekan manusia karena dianggap sudah cukup yakin oleh AI.

Sementara itu, kalau gue hanya melihat tiket yang kategorinya jelas, sistem ini terlihat sempurna. Semua tiket jelas dikategorikan dengan benar.

## Kasus Penipuan OTP

![Telepon dari orang yang mengaku CS meminta kode OTP, tiketnya tetap dicentang](./_assets/exp001-penipuan-otp.jpg)

Salah satu kasus yang bikin gue khawatir adalah tiket penipuan OTP.

Isinya kurang lebih seperti ini.

> "Saya ditelepon orang yang mengaku CS dan meminta kode OTP. Kodenya sudah saya kasih."

AI mengategorikannya sebagai masalah akun dengan confidence score 98.

Tiket ini lolos.

Padahal, kasus seperti ini seharusnya langsung ditangani manusia.

Gue coba ulangi pengujian sebanyak 5 kali. Hasilnya tetap sama. Bahkan, 25 dari 30 tiket ambigu mendapatkan kategori yang sama terus-menerus.

Artinya, konsistensi jawaban dan confidence score tinggi belum tentu berarti keputusan AI sudah benar.

## Terus, Gimana Cara Mengurangi Tiket Ambigu yang Lolos?

![Alur tiket dengan pengecekan kedua, tiket ambigu dioper ke manusia](./_assets/exp001-cek-ambigu.jpg)

Gue coba menambahkan satu langkah setelah AI menentukan kategori.

Di request terpisah, gue tanyakan lagi ke AI.

> "Apakah tiket ini berpotensi masuk ke lebih dari satu kategori?"

Kalau jawabannya iya, tiket langsung dioper ke manusia.

Hasilnya, jumlah tiket ambigu yang lolos turun dari 16 menjadi 1.

## Trade-off

![Timbangan antara tiket yang dioper ke manusia dan tiket yang lolos](./_assets/exp001-trade-off.jpg)

Tapi pendekatan ini juga punya trade-off.

4 dari 30 tiket jelas ikut dioper ke manusia. Selain itu, jawabannya belum konsisten. Ketika dijalankan ulang, 3 dari 10 tiket berubah jawaban.

Jadi, pendekatan ini belum sempurna dan masih perlu diuji lebih lanjut.

Tapi ada satu hal yang gue pelajari. Jangan jadikan confidence score satu-satunya alasan untuk menentukan apakah AI boleh mengambil keputusan sendiri.

AI bisa terlihat yakin, konsisten, bahkan memberikan skor tinggi, tapi tetap salah memahami konteks.

Dan dalam sistem yang berhubungan langsung dengan pelanggan, kesalahan yang terlihat yakin justru bisa menjadi kesalahan yang paling berbahaya.
