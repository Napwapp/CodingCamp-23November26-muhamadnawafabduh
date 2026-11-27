# Requirements Document

## Introduction

Expense & Budget Visualizer adalah aplikasi web mobile-friendly berbasis HTML, CSS, dan Vanilla JavaScript yang membantu pengguna melacak pengeluaran harian secara lokal di browser. Aplikasi menyediakan form input transaksi, daftar riwayat pengeluaran yang dapat dihapus, tampilan total saldo yang diperbarui otomatis, serta pie chart visual distribusi pengeluaran per kategori. Semua data disimpan di browser menggunakan Local Storage API tanpa memerlukan backend server. Aplikasi juga mendukung kategori kustom, ringkasan bulanan, pengurutan transaksi, sorotan pengeluaran melebihi batas, dan toggle dark/light mode sebagai fitur opsional.

## Glossary

- **App**: Aplikasi web Expense & Budget Visualizer secara keseluruhan.
- **Transaction**: Satu catatan pengeluaran yang terdiri dari nama item, jumlah, dan kategori.
- **Category**: Klasifikasi pengeluaran; secara bawaan tersedia Food, Transport, dan Fun; dapat diperluas dengan kategori kustom.
- **Custom_Category**: Kategori yang ditambahkan sendiri oleh pengguna di luar kategori bawaan.
- **Transaction_List**: Komponen antarmuka yang menampilkan seluruh daftar transaksi yang telah ditambahkan.
- **Balance_Display**: Komponen antarmuka yang menampilkan total akumulasi seluruh pengeluaran.
- **Chart**: Komponen pie chart yang memvisualisasikan distribusi pengeluaran per kategori.
- **Input_Form**: Formulir antarmuka untuk memasukkan data transaksi baru.
- **Local_Storage**: Browser Local Storage API yang digunakan sebagai penyimpanan data sisi klien.
- **Budget_Limit**: Nilai ambang batas pengeluaran yang ditetapkan pengguna per kategori.
- **Monthly_Summary**: Ringkasan agregat pengeluaran yang dikelompokkan berdasarkan bulan kalender.
- **Sort_Order**: Urutan tampilan transaksi berdasarkan kriteria jumlah atau kategori.
- **Theme**: Tampilan visual aplikasi; bernilai "light" atau "dark".

---

## Requirements

### Requirement 1: Input Form Transaksi

**User Story:** Sebagai pengguna, saya ingin mengisi formulir pengeluaran dengan nama item, jumlah, dan kategori, sehingga saya dapat mencatat setiap transaksi dengan data yang lengkap.

#### Acceptance Criteria

1. THE Input_Form SHALL menyediakan field teks untuk nama item, field angka untuk jumlah (amount), dan dropdown untuk memilih kategori.
2. WHEN pengguna mengirimkan Input_Form, THE App SHALL memvalidasi bahwa field nama item, jumlah, dan kategori semuanya telah diisi dengan nilai yang valid.
3. IF pengguna mengirimkan Input_Form dengan salah satu field kosong, THEN THE Input_Form SHALL menampilkan pesan kesalahan yang menjelaskan field mana yang belum diisi.
4. IF pengguna memasukkan nilai jumlah yang bukan angka positif, THEN THE Input_Form SHALL menampilkan pesan kesalahan bahwa jumlah harus berupa angka lebih dari nol.
5. WHEN pengguna berhasil mengirimkan Input_Form dengan semua field valid, THE App SHALL menambahkan transaksi baru ke Transaction_List dan mengosongkan field Input_Form.
6. THE Input_Form SHALL menyediakan pilihan kategori bawaan: Food, Transport, dan Fun.

---

### Requirement 2: Transaction List

**User Story:** Sebagai pengguna, saya ingin melihat daftar seluruh pengeluaran yang telah saya catat, sehingga saya dapat memantau riwayat transaksi dengan mudah.

#### Acceptance Criteria

1. THE Transaction_List SHALL menampilkan setiap transaksi dengan nama item, jumlah, dan kategori secara bersamaan dalam satu baris atau kartu.
2. THE Transaction_List SHALL mendukung scroll vertikal ketika jumlah transaksi melebihi tinggi area tampilan yang tersedia.
3. WHEN pengguna menekan tombol hapus pada suatu transaksi, THE App SHALL menghapus transaksi tersebut dari Transaction_List.
4. WHEN Transaction_List tidak memiliki transaksi, THE Transaction_List SHALL menampilkan pesan kosong yang menginformasikan bahwa belum ada transaksi.
5. THE Transaction_List SHALL mempertahankan seluruh data transaksi di Local_Storage sehingga data tetap tersedia setelah halaman di-refresh.

---

### Requirement 3: Total Balance

**User Story:** Sebagai pengguna, saya ingin melihat total saldo pengeluaran saya di bagian atas halaman, sehingga saya dapat langsung mengetahui berapa total yang telah saya keluarkan.

#### Acceptance Criteria

1. THE Balance_Display SHALL menampilkan akumulasi jumlah seluruh transaksi yang ada di Transaction_List.
2. WHEN pengguna menambahkan transaksi baru melalui Input_Form, THE Balance_Display SHALL memperbarui nilai total secara otomatis tanpa perlu memuat ulang halaman.
3. WHEN pengguna menghapus transaksi dari Transaction_List, THE Balance_Display SHALL memperbarui nilai total secara otomatis untuk mencerminkan pengurangan tersebut.
4. WHEN Transaction_List tidak memiliki transaksi, THE Balance_Display SHALL menampilkan nilai nol.

---

### Requirement 4: Visual Chart

**User Story:** Sebagai pengguna, saya ingin melihat pie chart distribusi pengeluaran per kategori, sehingga saya dapat memahami pola pengeluaran saya secara visual.

#### Acceptance Criteria

1. THE Chart SHALL menampilkan pie chart yang memvisualisasikan proporsi total pengeluaran untuk setiap kategori yang memiliki minimal satu transaksi.
2. WHEN pengguna menambahkan transaksi baru, THE Chart SHALL memperbarui tampilan secara otomatis tanpa memuat ulang halaman.
3. WHEN pengguna menghapus transaksi, THE Chart SHALL memperbarui tampilan secara otomatis untuk mencerminkan perubahan distribusi kategori.
4. THE Chart SHALL menampilkan label atau legenda yang mengidentifikasi setiap irisan kategori beserta persentasenya.
5. WHEN Transaction_List tidak memiliki transaksi, THE Chart SHALL menampilkan kondisi kosong atau pesan pengganti yang sesuai.
6. THE App SHALL menggunakan Chart.js atau library charting berbasis JavaScript yang setara untuk merender Chart.

---

### Requirement 5: Penyimpanan Data Lokal

**User Story:** Sebagai pengguna, saya ingin data pengeluaran saya tetap tersimpan setelah saya menutup atau me-refresh browser, sehingga saya tidak kehilangan catatan yang sudah saya buat.

#### Acceptance Criteria

1. WHEN pengguna menambahkan transaksi baru, THE App SHALL menyimpan seluruh data transaksi yang diperbarui ke Local_Storage.
2. WHEN pengguna menghapus suatu transaksi, THE App SHALL memperbarui data transaksi di Local_Storage untuk mencerminkan penghapusan tersebut.
3. WHEN halaman pertama kali dimuat, THE App SHALL membaca data transaksi dari Local_Storage dan memulihkan Transaction_List, Balance_Display, serta Chart ke kondisi terakhir yang tersimpan.
4. THE App SHALL menyimpan data transaksi dalam format JSON di Local_Storage.

---

### Requirement 6: Kategori Kustom

**User Story:** Sebagai pengguna, saya ingin menambahkan kategori pengeluaran sendiri di luar pilihan bawaan, sehingga saya dapat menyesuaikan klasifikasi pengeluaran sesuai kebutuhan saya.

#### Acceptance Criteria

1. THE Input_Form SHALL menyediakan opsi bagi pengguna untuk menambahkan Custom_Category baru selain kategori bawaan yang tersedia.
2. WHEN pengguna menambahkan Custom_Category, THE App SHALL menambahkan kategori tersebut ke daftar pilihan kategori di Input_Form.
3. THE App SHALL menyimpan seluruh Custom_Category ke Local_Storage sehingga tersedia kembali setelah halaman di-refresh.
4. IF pengguna memasukkan nama Custom_Category yang kosong atau duplikat dari kategori yang sudah ada, THEN THE App SHALL menampilkan pesan kesalahan dan tidak menyimpan kategori tersebut.

---

### Requirement 7: Ringkasan Bulanan

**User Story:** Sebagai pengguna, saya ingin melihat ringkasan total pengeluaran per bulan, sehingga saya dapat memantau tren pengeluaran bulanan saya.

#### Acceptance Criteria

1. THE App SHALL menyediakan tampilan Monthly_Summary yang mengelompokkan dan menjumlahkan pengeluaran berdasarkan bulan dan tahun kalender.
2. THE Monthly_Summary SHALL menampilkan total pengeluaran untuk setiap bulan yang memiliki minimal satu transaksi.
3. WHEN pengguna menambahkan atau menghapus transaksi, THE Monthly_Summary SHALL memperbarui data ringkasan secara otomatis.

---

### Requirement 8: Pengurutan Transaksi

**User Story:** Sebagai pengguna, saya ingin mengurutkan daftar transaksi berdasarkan jumlah atau kategori, sehingga saya dapat menemukan dan menganalisis transaksi tertentu dengan lebih mudah.

#### Acceptance Criteria

1. THE App SHALL menyediakan kontrol Sort_Order yang memungkinkan pengguna mengurutkan Transaction_List berdasarkan jumlah secara ascending atau descending.
2. THE App SHALL menyediakan kontrol Sort_Order yang memungkinkan pengguna mengurutkan Transaction_List berdasarkan kategori secara alfabetis.
3. WHEN pengguna mengubah Sort_Order, THE Transaction_List SHALL memperbarui urutan tampilan secara otomatis tanpa memuat ulang halaman.
4. WHEN pengguna menambahkan transaksi baru, THE Transaction_List SHALL menerapkan Sort_Order yang sedang aktif pada daftar yang diperbarui.

---

### Requirement 9: Sorotan Pengeluaran Melebihi Batas

**User Story:** Sebagai pengguna, saya ingin menetapkan batas pengeluaran per kategori dan mendapat peringatan visual saat batas tersebut terlampaui, sehingga saya dapat mengelola anggaran dengan lebih disiplin.

#### Acceptance Criteria

1. THE App SHALL memungkinkan pengguna menetapkan Budget_Limit berupa nilai numerik untuk setiap kategori.
2. WHEN total pengeluaran suatu kategori melebihi Budget_Limit yang ditetapkan, THE App SHALL menampilkan indikator visual yang membedakan kategori tersebut dari kategori yang masih dalam batas.
3. THE App SHALL menyimpan nilai Budget_Limit ke Local_Storage sehingga tersedia kembali setelah halaman di-refresh.
4. WHEN pengguna menghapus transaksi dan total pengeluaran suatu kategori kembali di bawah Budget_Limit, THE App SHALL menghapus indikator peringatan visual untuk kategori tersebut.

---

### Requirement 10: Toggle Dark/Light Mode

**User Story:** Sebagai pengguna, saya ingin beralih antara tampilan gelap dan terang, sehingga saya dapat menggunakan aplikasi dengan nyaman di berbagai kondisi pencahayaan.

#### Acceptance Criteria

1. THE App SHALL menyediakan tombol toggle yang memungkinkan pengguna beralih antara Theme "light" dan Theme "dark".
2. WHEN pengguna mengaktifkan Theme "dark", THE App SHALL menerapkan palet warna gelap pada seluruh elemen antarmuka.
3. WHEN pengguna mengaktifkan Theme "light", THE App SHALL menerapkan palet warna terang pada seluruh elemen antarmuka.
4. THE App SHALL menyimpan preferensi Theme yang dipilih pengguna ke Local_Storage.
5. WHEN halaman dimuat, THE App SHALL memulihkan Theme terakhir yang dipilih pengguna dari Local_Storage.

---

### Requirement 11: Kompatibilitas Browser dan Performa

**User Story:** Sebagai pengguna, saya ingin aplikasi berjalan dengan baik di browser modern yang umum digunakan, sehingga saya tidak perlu menginstal perangkat lunak tambahan.

#### Acceptance Criteria

1. THE App SHALL berfungsi dengan benar di versi terkini browser Chrome, Firefox, Edge, dan Safari.
2. THE App SHALL merender seluruh antarmuka menggunakan HTML, CSS, dan Vanilla JavaScript tanpa framework JavaScript seperti React atau Vue.
3. THE App SHALL memuat dan menampilkan antarmuka utama dalam waktu kurang dari 3 detik pada koneksi broadband standar.
4. WHEN pengguna menambahkan atau menghapus transaksi, THE App SHALL memperbarui Balance_Display, Transaction_List, dan Chart dalam waktu kurang dari 200ms.

---

### Requirement 12: Struktur File Aplikasi

**User Story:** Sebagai pengembang, saya ingin kode aplikasi diorganisasi dengan struktur file yang bersih dan konsisten, sehingga pemeliharaan dan pengembangan lanjutan menjadi lebih mudah.

#### Acceptance Criteria

1. THE App SHALL menggunakan tepat satu file CSS yang ditempatkan di dalam direktori `css/`.
2. THE App SHALL menggunakan tepat satu file JavaScript yang ditempatkan di dalam direktori `js/`.
3. THE App SHALL menggunakan satu file HTML utama sebagai titik masuk aplikasi di direktori root proyek.
