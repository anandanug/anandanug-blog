# SEO dan pengindeksan

Status per 3 Desember 2026. Domain kanonik: `https://www.anandanugg.com/`.

## Yang dicek otomatis

`pnpm build && pnpm test:seo` (juga jalan di CI setelah Build) membaca `dist/` dan gagal kalau:

- sitemap tidak sama persis dengan halaman yang bisa diindeks, ada halaman `_*`, atau post tanpa `lastmod`
- `robots.txt` tidak menunjuk ke `sitemap-index.xml`
- halaman tidak punya tepat satu canonical (= URL sitemap), tepat satu `<h1>`, atau `lang` ≠ `id`
- `<title>` > 60 karakter, atau meta description di luar 120–160 karakter
- title/description dobel antarhalaman
- post tanpa `og:type=article` atau JSON-LD `BlogPosting` yang valid

## Menulis post baru

Tambahkan di frontmatter:

```yaml
seoTitle: 'Judul pendek untuk Google' # ≤ 39 karakter supaya " · Ananda A. Ramadhan" muat
description: '120–160 karakter, sebut kueri utamanya secara alami.'
updatedDate: '2026-12-10' # hanya kalau post direvisi berarti
```

Tanpa `description`, situs memakai potongan paragraf pertama. Tesnya tetap mengecek panjangnya.

## Langkah manual (harus kamu yang lakukan)

1. **Google Search Console → Add property → Domain** `anandanugg.com`. Tambahkan record DNS TXT yang diberikan di pengelola DNS, lalu Verify. Domain property mencakup www/apex/http/https sekaligus.
2. **Sitemaps** → submit `https://www.anandanugg.com/sitemap-index.xml`.
3. **URL Inspection** untuk tiap post (4 URL) → _Request indexing_. Batasnya sekitar 10/hari.
4. **Bing Webmaster Tools** → _Import from Google Search Console_ (sekali klik, gratis traffic Bing/DuckDuckGo).
5. **Isi `sameAs`** di `src/config.ts` dengan URL profil publikmu (GitHub, LinkedIn, X). Ini menghubungkan author di JSON-LD dengan identitasmu.
6. **Backlink pertama.** Situs baru tanpa link masuk sering lama tidak di-crawl. Yang realistis:
   - URL blog di bio/profil GitHub dan LinkedIn (featured section)
   - bagikan post Confidence Score 98 dan Reviewer 20% di komunitas AI/engineering berbahasa Indonesia, atau thread LinkedIn yang menautkan post
   - post Paul Graham: belum ada rangkuman berbahasa Indonesia untuk esai itu, jadi layak dibagikan di komunitas startup lokal
7. **Log Googlebot:** Vercel dashboard → project → Logs, filter user agent `Googlebot`. Kalau 1–2 minggu setelah submit tidak ada hit, masalahnya penemuan (link), bukan tag.

## Cek lagi 4–8 minggu setelah submit

| Di mana                       | Yang dicek                                    | Target                                               |
| ----------------------------- | --------------------------------------------- | ---------------------------------------------------- |
| GSC → Pages                   | Indexed                                       | = jumlah post + halaman list (9 sekarang)            |
| GSC → Pages → Why not indexed | "Duplicate, Google chose different canonical" | 0                                                    |
| GSC → URL Inspection          | "Google-selected canonical"                   | sama dengan "User-declared canonical"                |
| GSC → Performance → Queries   | impresi untuk kueri di bawah                  | ada impresi; CTR rendah → perbaiki title/description |
| GSC → Enhancements            | Article/structured data                       | 0 error                                              |

## Kueri target per post

Sumber: autocomplete Google (hl=id, gl=id), 3 Des 2026. Ini bukti bahwa orang mencarinya, bukan volume. Konfirmasi lewat GSC Performance atau Google Trends (ID).

| Post                | Kueri utama                           | Kueri sekunder                                                                 |
| ------------------- | ------------------------------------- | ------------------------------------------------------------------------------ |
| Paul Graham         | cara jadi miliarder                   | cara jadi miliarder sebelum usia 30, how to earn a billion dollars paul graham |
| Confidence Score 98 | confidence score llm                  | ai untuk customer service, halusinasi ai                                       |
| Reviewer 20%        | human in the loop                     | evaluasi output ai, risk based sampling                                        |
| Adam Smith          | gaji tidak sebanding dengan pekerjaan | the wealth of nations, value creation adalah                                   |
| 360 Degree Leader   | pelajaran dari the 360 degree leader  | implementasi the 360 degree leader, the 360 degree leader summary              |

Permintaan pencarian berbahasa Indonesia untuk post Confidence Score 98 dan Reviewer 20% tipis; nilai post itu lebih banyak dari long tail dan dibagikan.

Post 360 Degree Leader (17 Des 2026): kedua kueri utamanya tidak memunculkan saran autocomplete (hl=id, gl=id). Saran yang muncul hanya versi Inggris (summary, review, pdf). Pilihan seoTitle masih tebakan sampai ada data GSC.

## Log perubahan seoTitle

Bandingkan CTR di GSC → Performance (filter URL) 4 minggu setelah tanggal perubahan.

| Tanggal    | Post              | Title lama                                                                                        | seoTitle baru                        | CTR awal                      | Cek lagi   |
| ---------- | ----------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------ | ----------------------------- | ---------- |
| 2026-12-17 | 360 Degree Leader | Gue Berhenti Nunggu Ditunjuk, dan Mulai Baca The 360 Degree Leader (66 kar., tidak pernah tayang) | Pelajaran dari The 360 Degree Leader | – (post baru, belum ada data) | 2027-01-14 |

## Temuan yang belum diubah

- `/about` dan `/about/` sama-sama 200. Canonical sudah menunjuk ke versi `/`, jadi aman. `trailingSlash` di Vercel tidak dipakai karena akan me-redirect `/api/view`.
- `http://anandanugg.com/` butuh 2 redirect (308) untuk sampai ke `https://www.`: dulu HTTP → HTTPS di host yang sama (otomatis dari Vercel, sebelum aturan domain), baru apex → `www`. Ini disengaja dan tidak bisa disingkat lewat Vercel → Domains. Urutan ini juga yang dibutuhkan HSTS, supaya browser menerima header HSTS untuk apex. Varian lain hanya 1 redirect, dan `https://www.` langsung 200.
- PageSpeed (mobile, post Adam Smith, versi live sebelum perubahan ini): Performance 100, SEO 100, LCP 0,9 s, CLS 0. Accessibility 90 karena kontras warna dan urutan heading; gambar tanpa `width`/`height`.
