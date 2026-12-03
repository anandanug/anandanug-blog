---
title: 'Experiment 002: Kalau Reviewer Bisa Ngecek 20% Output AI, Mana yang Harus Dicek Duluan?'
viewId: experiment-002-kalau-reviewer-bisa-ngecek-20-persen-output-ai
seoTitle: 'Human in the Loop: Cek 20% yang Mana?'
description: 'Human in the loop dengan budget review 20%: output AI mana yang dicek duluan? Gue bandingin sampling acak vs berbasis risiko, plus cara bangun eval set.'
pubDate: '2026-12-02'
tags:
  - AI
  - Engineering
---

Ada satu prinsip desain _human in the loop_ yang hampir semua orang setuju. Reviewer jangan ngecek acak, fokusin ke output yang risikonya tinggi. Terus keputusan reviewer disimpan buat ngisi eval set.

Gue juga setuju. Sampai gue coba ukur sendiri.

Lebih detailnya, prinsip ini isinya dua hal.

- **Sampling berbasis risiko.** Reviewer difokusin ke output yang confidence modelnya rendah dan dampaknya tinggi.
- **Keputusan reviewer disimpan** jadi data berlabel yang terus ngisi eval set.

Kedengarannya masuk akal banget. Ngapain reviewer ngecek output yang modelnya udah yakin dan dampaknya kecil?

Masalahnya, jarang ada yang bilang seberapa besar bedanya. Dan gue penasaran. Jadi gue bikin eksperimen kecil buat ngukurnya.

## Setup Eksperimennya

![Alur eksperimen, dari klasifikasi model sampai hasil review](./_assets/exp002-workflow.jpg)

Gue butuh data yang bikin model cukup sering salah. Kalau modelnya hampir selalu benar, gak ada error yang bisa "ditangkap" reviewer.

Makanya kali ini gue pakai [Banking77](https://github.com/PolyAI-LDN/task-specific-datasets/tree/master/banking_data), dataset publik dari PolyAI berisi pertanyaan nasabah bank dalam bahasa Inggris dengan 77 intent yang mirip-mirip. Ada `pending_transfer`, ada `transfer_timing`, ada `balance_not_updated_after_bank_transfer`. Manusia aja bisa bingung bedainnya.

Modelnya sengaja yang kecil, gpt-6-luna tanpa reasoning. Tiap pertanyaan diklasifikasi ke satu intent, plus confidence 0 sampai 100.

Hasilnya di 616 pertanyaan kayak gini.

- Model benar 492, salah 124 (error rate 0,20).
- Gue tandai 15 intent sebagai berdampak tinggi (penipuan, kartu atau HP hilang, uang hilang, kena tagih dobel). Daftar ini dikunci sebelum lihat hasil model.
- Ada 120 pertanyaan berdampak tinggi, dan 25 di antaranya salah diklasifikasi model.

Pertanyaannya jadi konkret. Kalau reviewer sanggupnya ngecek sebagian, berapa dari 25 error penting itu yang ketemu?

## Empat Strategi yang Diadu

| Strategi          | Cara milih item yang direview                                                       |
| ----------------- | ----------------------------------------------------------------------------------- |
| Acak              | Ambil acak dari semua item                                                          |
| Confidence rendah | Urutkan dari confidence paling rendah, ambil dari atas                              |
| Dampak            | Prioritaskan item yang intent tebakannya berdampak tinggi                           |
| Risiko            | Gabungan dampak dan confidence, dibagi ke 4 strata dengan bobot tetap (50/25/15/10) |

Strategi Risiko ini yang paling mirip prinsip tadi. Item dibagi ke 4 strata berdasarkan dampak intent tebakan (tinggi atau rendah) dan confidence (di bawah 90 atau 90 ke atas). Tiap strata dapat jatah kuota tetap.

| Strata                         | Jatah kuota |
| ------------------------------ | ----------- |
| Dampak tinggi, confidence < 90 | 50%         |
| Dampak rendah, confidence < 90 | 25%         |
| Dampak tinggi, confidence ≥ 90 | 15%         |
| Dampak rendah, confidence ≥ 90 | 10%         |

Kalau isi strata lebih sedikit dari jatahnya, sisa kuotanya pindah ke strata berikutnya. Di dalam strata, item dipilih acak.

Satu detail yang penting banget. Strategi sampling cuma bisa lihat dampak dari intent yang **ditebak model**, sama kayak di produksi. Sedangkan "error berdampak tinggi" dihitung dari **label aslinya**. Jadi kalau kasus uang hilang ditebak model sebagai pertanyaan biasa, strategi berbasis dampak gak akan lihat itu sebagai kasus penting.

Reviewer disimulasikan sempurna (selalu kasih label yang benar), dan tiap strategi yang ada unsur acaknya diulang 1.000 kali dengan pengacakan berbeda.[^seed]

## Hasil 1. Risiko Kalah dari Sort by Confidence

![Error berdampak tinggi yang ketangkap per strategi](./_assets/exp002-error-ketangkap.png)

Di kuota 20% (123 item direview), dari 25 error berdampak tinggi, rata-rata yang ketangkap kayak gini.

| Strategi          | Ketangkap (dari 25) |
| ----------------- | ------------------- |
| Acak              | 4,9                 |
| Dampak            | 9,4                 |
| Risiko            | 10,7                |
| Confidence rendah | 11,0                |

Risiko nangkep 2,17 kali lebih banyak dari Acak. Rasio di atas 3 kali baru kejadian di kuota 10%.

Yang lebih menarik, aturan paling sederhana, "review yang confidence paling rendah dulu", nangkep sama banyak atau lebih banyak dari strategi Risiko di semua kuota. Di kuota 30% bedanya makin jauh, 17,4 lawan 13,1.

:::note[plot twist]
Strata yang gue rancang dengan bobot rapi itu kalah sama satu baris _sort by confidence_.
:::

## Kenapa Strategi Dampak Kurang Bagus?

Ini temuan yang menurut gue paling penting dari seluruh eksperimen.

:::note[temuan utama]
**16 dari 25 error berdampak tinggi ditebak model sebagai intent berdampak rendah.**
:::

Misalnya pertanyaan ini.

> "I transferred some money but it is yet to arrive."

Label aslinya `balance_not_updated_after_bank_transfer` (berdampak tinggi, uang nasabah belum masuk). Model nebak `pending_transfer` dengan confidence 98. Yakin banget, dan masuk kategori berdampak rendah. Strategi berbasis dampak lewat gitu aja.

Polanya masuk akal. Model yang salah nebak intent, ya salah juga nebak dampaknya. Dampak itu turunan dari tebakan, jadi kalau tebakannya meleset, sinyal dampaknya ikut meleset.

Efek sampingnya lucu. Kalau yang dihitung semua error, bukan cuma yang berdampak tinggi, strategi Dampak malah nangkep lebih sedikit dibanding Acak (18,5 lawan 24,7 dari 124 error). Soalnya tebakan berdampak tinggi dengan confidence 90 ke atas justru jarang salah, cuma 9 dari 97 item. Reviewer jadi sibuk ngecek item yang sebenarnya udah benar.

Strategi Risiko juga kena imbasnya. Strata "dampak tinggi + confidence rendah" yang dapet bobot 50% ternyata isinya cuma 14 item, padahal di kuota 20% jatahnya sekitar 61 item. Bobotnya langsung kepotong, sisa kuotanya pindah ke strata lain.

Catatan jujur, beberapa "error" itu lebih mirip label Banking77 yang bisa diperdebatkan. Contohnya "My transfer is pending." dilabeli `balance_not_updated_after_bank_transfer`, dan model jawab `pending_transfer`. Label tetap gue pakai apa adanya, tapi angka di atas perlu dibaca dengan catatan itu.

## Hasil 2. Eval Set dari Review Itu Bias

![Error rate dari item yang direview vs angka aslinya (0,20)](./_assets/exp002-error-rate-eval-set.png)

Bagian kedua prinsip tadi bilang keputusan reviewer dipakai buat ngisi eval set. Gue cek, kalau item yang direview itu dipakai buat ngitung error rate model, angkanya akurat gak?

Error rate aslinya 0,20. Yang kelihatan dari item yang direview kayak gini.

| Sumber eval set                            | Error rate terlihat                               |
| ------------------------------------------ | ------------------------------------------------- |
| Acak                                       | 0,20                                              |
| Risiko                                     | 0,40                                              |
| Confidence rendah                          | 0,48                                              |
| Risiko, dikoreksi bobot (Horvitz-Thompson) | 0,20 rata-rata, tapi sebaran antar seed 0,08–0,38 |

Kalau eval set lo diisi dari review berbasis risiko, model lo bakal kelihatan dua kali lebih jelek dari aslinya. Wajar sih, isinya kasus sulit semua.

Bisa dikoreksi pakai pembobotan Horvitz-Thompson.[^ht] Rata-ratanya memang balik ke 0,20. Tapi sebarannya lebar banget. Bandingin sama sampel acak yang sebarannya 0,14 sampai 0,26.

:::note[saling tarik]
Jadi dua elemen di prinsip itu sebenarnya saling tarik. **Sampel yang bagus buat nemuin error itu jelek buat ngukur error rate.** Bagian ini jarang gue lihat dibahas.
:::

## Hasil 3. Koreksi Reviewer Jadi Few-Shot

Satu lagi yang gue tes. Kalau koreksi dari reviewer dimasukin ke prompt sebagai contoh few-shot, model jadi lebih pinter gak?

Gue pakai 385 pertanyaan baru yang gak pernah dipakai sebagai contoh.

- Review berbasis Risiko nemu 54 koreksi (dipakai 30, batas maksimal).
- Review Acak nemu 22 koreksi.

| Varian prompt             | Akurasi | Akurasi item berdampak tinggi |
| ------------------------- | ------- | ----------------------------- |
| Tanpa contoh              | 317/385 | 63/75                         |
| Contoh dari review Risiko | 325/385 | 61/75                         |
| Contoh dari review Acak   | 322/385 | 65/75                         |

Naik dikit, sekitar 2 poin untuk contoh dari review Risiko, dan gak signifikan.[^ci] Di item berdampak tinggi malah turun.

Pas hasil varian Risiko dibongkar, kenaikannya numpuk di intent yang muncul di contoh (69 jadi 83 benar dari 110 item). Di intent lain malah turun (248 jadi 242 dari 275).

Contoh yang paling kelihatan.

> "I am still waiting for a money transfer to show"

Labelnya `pending_transfer`. Tanpa contoh, model jawab benar dengan confidence 96. Setelah lihat koreksi kayak "transfer belum masuk jadi `balance_not_updated_after_bank_transfer`", model ikut mindahin pertanyaan ini ke sana. Jadi salah.

Koreksi untuk kasus yang batasnya kabur ternyata bisa ngerusak kasus tetangganya.

## Bonus. Structured Outputs Bisa Jebol

Ini temuan sampingan, tapi relevan buat yang deploy di produksi.

Ada 617 respons untuk 616 pertanyaan.[^617] Dari situ, 3 gak sesuai format walaupun pakai Structured Outputs mode strict. JSON-nya valid, terus model lanjut nulis teks random di belakangnya. Salah satunya nulis "systems analyst" berulang-ulang sampai mentok batas token. Ada juga yang nambahin `(wait invalid JSON extra?) Need exact object.` lengkap sama karakter acak.

Di 1.205 respons lainnya, 0 kasus. Tapi kalau parser lo pakai `json.loads` ketat, 3 dari 617 itu udah cukup buat bikin pipeline error. Gue akhirnya pakai kebijakan "ambil objek JSON pertama".

## Jadi, Prinsipnya Salah?

Enggak. Sampling berbasis risiko memang lebih bagus dari acak, sekitar 2 kali di kuota 20% dan 3 kali di kuota 10%. Dan keputusan reviewer memang berguna sebagai data berlabel.

Tapi kalau gue harus desain workflow review beneran setelah eksperimen ini, ada beberapa hal yang bakal gue lakuin beda.

1. **Mulai dari "confidence terendah dulu" sebagai baseline.** Sebelum bikin strata yang ribet, cek dulu apakah strata itu beneran ngalahin satu baris sort.
2. **Jangan percaya dampak yang dibaca dari tebakan model.** Kalau tebakannya salah, dampaknya ikut salah. Di data ini, 16 dari 25 error penting sembunyi di sana.
3. **Kalau hasil review masuk eval set, kasih bobot atau sisihin sebagian kuota buat sampel acak.** Opsi sampel acak ini belum gue uji, tapi tanpa salah satunya, angka error rate lo bakal overestimate.
4. **Hati-hati pakai koreksi reviewer sebagai few-shot.** Efeknya kecil, dan bisa geser batas antar intent yang mirip.

## Batasannya

Biar adil, eksperimen ini punya banyak keterbatasan.

- Reviewer disimulasikan sempurna. Reviewer manusia bisa salah, dan label Banking77 sendiri ada yang bisa diperdebatkan.
- Satu dataset, satu model, satu kali run per item.
- Daftar intent berdampak tinggi, ambang confidence 90, dan bobot strata dikunci sebelum lihat data. Desain strata lain bisa ngasih hasil lain.
- Eksperimen few-shot pakai satu seed aja, dan jumlah contohnya beda (30 vs 22).

Total biaya API eksperimen ini sekitar \$0,26.

Yang belum gue uji, gimana kalau reviewernya gak sempurna? Misalnya reviewer dikasih tahu jawaban model duluan, apakah dia cenderung ikut setuju? Itu salah satu jebakan yang sering muncul di workflow review, dan kayaknya bisa jadi eksperimen berikutnya.

## Referensi

- Dataset: [Banking77, PolyAI-LDN/task-specific-datasets](https://github.com/PolyAI-LDN/task-specific-datasets/tree/master/banking_data)
- Casanueva dkk. (2020). _Efficient Intent Detection with Dual Sentence Encoders._ Paper yang memperkenalkan Banking77.

[^seed]: Tiap pengulangan pakai seed (angka awal pengacakan) yang berbeda, jadi item yang terpilih juga beda. Strategi Confidence rendah juga punya sebaran kecil, karena item dengan confidence yang sama urutannya diacak.

[^ht]: Tiap item dibobot sesuai kebalikan peluangnya terpilih. Item dari strata yang jarang diambil dapet bobot lebih besar, jadi hasilnya kembali mewakili seluruh data.

[^ci]: Interval kepercayaan 95% untuk selisih akurasinya dari minus 0,5 sampai 4,7 poin. Karena rentangnya masih melewati nol, kenaikan 2 poin itu belum bisa dibedakan dari kebetulan.

[^617]: Selisih satu karena ada satu pertanyaan yang dikirim ulang, setelah respons pertamanya mentok batas token. Respons pertama itu termasuk salah satu dari 3 kasus.
