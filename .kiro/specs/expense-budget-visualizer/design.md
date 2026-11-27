# Design Document

## Overview

Expense & Budget Visualizer adalah aplikasi web satu halaman (single-page application) berbasis HTML, CSS, dan Vanilla JavaScript. Aplikasi ini membantu pengguna mencatat pengeluaran harian, memvisualisasikan distribusi pengeluaran per kategori melalui pie chart, serta memberi peringatan saat pengeluaran melebihi batas yang ditetapkan. Semua data disimpan di browser menggunakan Local Storage API sehingga tidak memerlukan backend atau koneksi internet setelah halaman pertama kali dimuat.

Tujuan utama desain ini adalah:

- Menjaga semua logika dalam satu file JavaScript (`js/app.js`) untuk kemudahan pemeliharaan.
- Menggunakan Chart.js via CDN untuk rendering pie chart tanpa dependensi build tool.
- Memastikan antarmuka responsif dan mobile-friendly dengan satu file CSS (`css/style.css`).
- Mendukung operasi CRUD transaksi, kategori kustom, budget limit, ringkasan bulanan, pengurutan, dan dark/light mode.

---

## Architecture

Aplikasi ini mengikuti pola **Module Pattern** berbasis Vanilla JavaScript — tidak ada framework. Seluruh state aplikasi dikelola dalam satu objek global `AppState` di memori, disinkronkan ke Local Storage pada setiap mutasi.

```mermaid
graph TD
    A[index.html] -->|loads| B[css/style.css]
    A -->|loads CDN| C[Chart.js]
    A -->|loads| D[js/app.js]

    D --> E[AppState\n- transactions[]\n- categories[]\n- budgetLimits{}\n- theme\n- sortOrder]
    D --> F[LocalStorage\nSyncLayer]
    D --> G[UI Renderer]
    D --> H[Event Handlers]

    E <-->|read/write| F
    E -->|drives| G
    G --> I[Transaction List]
    G --> J[Balance Display]
    G --> K[Pie Chart via Chart.js]
    G --> L[Monthly Summary]
    G --> M[Budget Indicators]
    H -->|mutates| E
```

**Alur data satu arah:**

1. Pengguna berinteraksi → Event Handler dipanggil
2. Event Handler memvalidasi input → memutasi `AppState`
3. Setiap mutasi `AppState` → `syncToStorage()` dipanggil
4. Setelah mutasi → `renderAll()` dipanggil untuk memperbarui seluruh tampilan

---

## Components and Interfaces

### 1. AppState (State Management)

Objek tunggal yang menjadi sumber kebenaran seluruh data aplikasi.

```javascript
const AppState = {
  transactions: [],   // Transaction[]
  categories: [],     // string[]
  budgetLimits: {},   // Record<categoryName, number>
  theme: 'light',     // 'light' | 'dark'
  sortOrder: 'none',  // 'none' | 'amount-asc' | 'amount-desc' | 'category-asc'
};
```

### 2. LocalStorage Sync Layer

| Fungsi | Deskripsi |
|---|---|
| `loadFromStorage()` | Membaca semua data dari Local Storage saat halaman dimuat |
| `syncToStorage()` | Menulis seluruh `AppState` ke Local Storage setelah setiap mutasi |

Kunci Local Storage yang digunakan:
- `ebt_transactions` — array transaksi dalam format JSON
- `ebt_categories` — array kategori kustom dalam format JSON
- `ebt_budget_limits` — objek budget limit dalam format JSON
- `ebt_theme` — string tema (`'light'` atau `'dark'`)

### 3. Input Form Component

| Elemen | Tipe | Validasi |
|---|---|---|
| `#item-name` | `<input type="text">` | Tidak boleh kosong / hanya spasi |
| `#amount` | `<input type="number">` | Angka positif > 0 |
| `#category-select` | `<select>` | Harus dipilih |
| `#add-btn` | `<button>` | Pemicu submit |
| `#custom-category-input` | `<input type="text">` | Tidak kosong, tidak duplikat |
| `#add-category-btn` | `<button>` | Pemicu tambah kategori |
| `#error-message` | `<p>` | Area tampilan pesan error |

Fungsi utama:
- `validateForm(name, amount, category): { valid: boolean, errors: string[] }`
- `handleAddTransaction(event)`
- `handleAddCustomCategory(event)`
- `clearForm()`

### 4. Transaction List Component

| Fungsi | Deskripsi |
|---|---|
| `renderTransactionList(transactions)` | Merender ulang seluruh daftar transaksi |
| `handleDeleteTransaction(id)` | Menghapus transaksi berdasarkan ID |
| `applySortOrder(transactions, sortOrder)` | Mengembalikan salinan array yang diurutkan |

Setiap item transaksi dirender sebagai `<li>` atau `<div>` dengan tombol hapus.

### 5. Balance Display Component

| Fungsi | Deskripsi |
|---|---|
| `calculateTotal(transactions): number` | Menjumlahkan seluruh `amount` |
| `renderBalanceDisplay(total)` | Memperbarui elemen `#balance-display` |

### 6. Chart Component

| Fungsi | Deskripsi |
|---|---|
| `calculateCategoryTotals(transactions): Record<string, number>` | Menghitung total per kategori |
| `renderChart(categoryTotals)` | Merender/memperbarui instance Chart.js |
| `destroyChart()` | Menghancurkan instance chart sebelum membuat yang baru |

Chart.js diinisialisasi pada `<canvas id="expense-chart">` dengan tipe `'pie'`.

### 7. Monthly Summary Component

| Fungsi | Deskripsi |
|---|---|
| `groupByMonth(transactions): Record<string, number>` | Mengelompokkan transaksi berdasarkan `YYYY-MM` |
| `renderMonthlySummary(grouped)` | Merender tabel/daftar ringkasan bulanan |

### 8. Budget Limit Component

| Fungsi | Deskripsi |
|---|---|
| `renderBudgetInputs(categories, budgetLimits)` | Merender input budget per kategori |
| `handleSetBudgetLimit(category, value)` | Menyimpan budget limit ke `AppState` |
| `checkBudgetExceeded(categoryTotals, budgetLimits): string[]` | Mengembalikan daftar kategori yang melebihi limit |
| `renderBudgetIndicators(exceededCategories)` | Menerapkan indikator visual (class CSS) pada kategori melebihi limit |

### 9. Sort Control Component

| Fungsi | Deskripsi |
|---|---|
| `handleSortChange(sortOrder)` | Memperbarui `AppState.sortOrder` dan merender ulang list |

### 10. Theme Toggle Component

| Fungsi | Deskripsi |
|---|---|
| `handleThemeToggle()` | Beralih antara `'light'` dan `'dark'` |
| `applyTheme(theme)` | Menambah/menghapus class `dark-mode` pada `<body>` |

---

## Data Models

### Transaction

```typescript
interface Transaction {
  id: string;          // UUID atau timestamp-based ID unik
  name: string;        // Nama item pengeluaran (tidak kosong)
  amount: number;      // Jumlah pengeluaran (> 0)
  category: string;    // Nama kategori
  date: string;        // ISO 8601 date string, contoh: "2024-01-15"
}
```

**Invariant:**
- `id` unik di antara semua transaksi
- `amount > 0`
- `name.trim().length > 0`
- `category` harus ada di `AppState.categories`
- `date` harus berupa string tanggal valid format `YYYY-MM-DD`

### AppState (lengkap)

```typescript
interface AppState {
  transactions: Transaction[];
  categories: string[];            // Minimal: ['Food', 'Transport', 'Fun']
  budgetLimits: Record<string, number>; // key = category name, value >= 0
  theme: 'light' | 'dark';
  sortOrder: 'none' | 'amount-asc' | 'amount-desc' | 'category-asc';
}
```

### Local Storage Schema

```json
{
  "ebt_transactions": "[{\"id\":\"...\",\"name\":\"...\",\"amount\":50000,\"category\":\"Food\",\"date\":\"2024-01-15\"}]",
  "ebt_categories": "[\"Food\",\"Transport\",\"Fun\",\"Shopping\"]",
  "ebt_budget_limits": "{\"Food\":300000,\"Transport\":150000}",
  "ebt_theme": "dark"
}
```

**Kebijakan serialisasi:**
- Semua data disimpan sebagai string JSON (Requirement 5.4).
- `loadFromStorage()` memanggil `JSON.parse()` dengan try/catch — jika parsing gagal, data direset ke nilai default.
- Tidak ada migrasi skema; perubahan format di masa depan harus menangani data lama secara graceful.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Validasi form menolak input tidak valid

*For any* kombinasi input nama item, jumlah, dan kategori di mana setidaknya satu field kosong atau jumlah bukan angka positif, fungsi `validateForm` SHALL mengembalikan `{ valid: false }` dan tidak menambahkan transaksi ke `AppState.transactions`.

**Validates: Requirements 1.2, 1.3, 1.4**

### Property 2: Penambahan transaksi valid memperbesar daftar

*For any* `AppState` yang valid dan input transaksi yang valid (nama tidak kosong, amount > 0, kategori ada), setelah `handleAddTransaction` dieksekusi, panjang `AppState.transactions` SHALL bertambah tepat satu elemen dan elemen terakhir SHALL memiliki data yang sesuai dengan input.

**Validates: Requirements 1.5, 2.1**

### Property 3: Total saldo adalah jumlah seluruh transaksi

*For any* array `transactions`, nilai yang dikembalikan oleh `calculateTotal(transactions)` SHALL sama dengan penjumlahan seluruh field `amount` dari setiap elemen array.

**Validates: Requirements 3.1, 3.2, 3.3, 3.4**

### Property 4: Penghapusan transaksi mengurangi daftar

*For any* `AppState` yang memiliki setidaknya satu transaksi, setelah `handleDeleteTransaction(id)` dieksekusi dengan `id` yang valid, panjang `AppState.transactions` SHALL berkurang satu dan tidak ada elemen dengan `id` tersebut yang tersisa.

**Validates: Requirements 2.3, 3.3**

### Property 5: Serialisasi data round-trip

*For any* array `Transaction[]` yang valid, mengonversi ke JSON string kemudian mem-parse kembali SHALL menghasilkan array yang ekuivalen secara nilai (setiap field pada setiap objek identik).

**Validates: Requirements 5.4**

### Property 6: Distribusi pie chart mencakup 100% kategori aktif

*For any* array `transactions` yang tidak kosong, hasil `calculateCategoryTotals(transactions)` SHALL memiliki tepat satu entri per kategori unik yang muncul di transaksi, dan jumlah seluruh nilai SHALL sama dengan `calculateTotal(transactions)`.

**Validates: Requirements 4.1, 4.4**

### Property 7: Kategori kustom tidak boleh kosong atau duplikat

*For any* `AppState.categories` yang ada, menambahkan kategori baru dengan nama yang sudah ada (case-insensitive comparison) atau nama yang hanya berisi spasi SHALL ditolak dan `AppState.categories` tidak berubah.

**Validates: Requirements 6.4**

### Property 8: Pengurutan tidak mengubah konten daftar

*For any* array `transactions` dan nilai `sortOrder` yang valid, hasil `applySortOrder(transactions, sortOrder)` SHALL berisi elemen yang sama persis (berdasarkan `id`) dengan array input, hanya dengan urutan yang berbeda.

**Validates: Requirements 8.1, 8.2, 8.3**

### Property 9: Budget limit terlampaui terdeteksi dengan benar

*For any* `categoryTotals` dan `budgetLimits`, fungsi `checkBudgetExceeded` SHALL mengembalikan tepat daftar kategori di mana `categoryTotals[cat] > budgetLimits[cat]`, dan tidak menyertakan kategori yang berada di bawah atau tepat pada limitnya.

**Validates: Requirements 9.2, 9.4**

### Property 10: Ringkasan bulanan mencakup semua transaksi

*For any* array `transactions`, hasil `groupByMonth(transactions)` SHALL memastikan bahwa jumlah semua nilai di map hasil sama dengan `calculateTotal(transactions)`, dan setiap transaksi terhitung tepat di satu entri bulan.

**Validates: Requirements 7.1, 7.2**

---

## Error Handling

### Validasi Input Form

| Kondisi Error | Penanganan |
|---|---|
| Field nama kosong / hanya spasi | Tampilkan pesan error spesifik di `#error-message`; form tidak disubmit |
| Amount bukan angka atau ≤ 0 | Tampilkan pesan error; form tidak disubmit |
| Kategori belum dipilih | Tampilkan pesan error; form tidak disubmit |
| Nama Custom_Category kosong | Tampilkan pesan error; kategori tidak ditambahkan |
| Nama Custom_Category duplikat | Tampilkan pesan error; kategori tidak ditambahkan |

### Local Storage

| Kondisi Error | Penanganan |
|---|---|
| `JSON.parse` gagal (data korup) | Tangkap exception, reset ke state default, lanjutkan |
| `localStorage.setItem` melempar QuotaExceededError | Tampilkan peringatan kepada pengguna; operasi tetap berlanjut di memori |
| Local Storage tidak tersedia | Feature-detect saat init; tampilkan pesan bahwa data tidak akan tersimpan |

### Chart.js

| Kondisi Error | Penanganan |
|---|---|
| CDN Chart.js gagal dimuat | Sembunyikan elemen `<canvas>`; tampilkan pesan fallback |
| Tidak ada transaksi saat render chart | Tampilkan pesan kosong di area chart; tidak memanggil `new Chart()` |

### Penghapusan Transaksi

| Kondisi Error | Penanganan |
|---|---|
| `id` tidak ditemukan di array | Operasi diabaikan secara diam (no-op); tidak ada error |

---

## Testing Strategy

### Pendekatan Pengujian

Aplikasi ini menggunakan dua lapisan pengujian yang saling melengkapi:

1. **Unit Tests** — Menguji fungsi murni (pure functions) secara terisolasi dengan contoh spesifik dan edge case.
2. **Property-Based Tests** — Menguji properti universal yang harus berlaku untuk semua input valid menggunakan library PBT.

### Library yang Digunakan

- **Property-Based Testing**: [fast-check](https://github.com/dubzzz/fast-check) (JavaScript/TypeScript, aktif dikembangkan, mendukung Node.js dan browser)
- **Test Runner**: [Vitest](https://vitest.dev/) (kompatibel dengan Vanilla JS, ringan, mendukung coverage)
- Setiap property test dikonfigurasi dengan **minimum 100 iterasi** (`numRuns: 100`).

### Unit Tests (Contoh Spesifik & Edge Case)

| Area | Skenario yang Diuji |
|---|---|
| `validateForm` | Form valid, nama kosong, amount = 0, amount negatif, amount bukan angka |
| `loadFromStorage` | Storage kosong, data valid, JSON korup |
| `calculateTotal` | Array kosong → 0, satu elemen, banyak elemen |
| `groupByMonth` | Array kosong, transaksi satu bulan, transaksi lintas bulan |
| `applySortOrder` | Sort by amount-asc, amount-desc, category-asc, sort pada array kosong |
| `checkBudgetExceeded` | Tepat di batas (tidak melebihi), 1 di atas batas, tidak ada budget set |
| Dark mode | Toggle dari light ke dark dan kembali |

### Property-Based Tests

Setiap property test mereferensikan properti dari Correctness Properties di atas dengan format tag:
`// Feature: expense-budget-visualizer, Property N: <property_text>`

| Property | Implementasi PBT |
|---|---|
| **Property 1** — Validasi form | Generate kombinasi input tidak valid; assert `validateForm` selalu mengembalikan `valid: false` |
| **Property 2** — Penambahan transaksi | Generate `AppState` valid + input transaksi valid; assert panjang bertambah 1 dan data cocok |
| **Property 3** — Total saldo akurat | Generate array `Transaction[]` acak; assert `calculateTotal` = `sum(amounts)` |
| **Property 4** — Penghapusan transaksi | Generate `AppState` dengan ≥1 transaksi + pilih id acak; assert panjang berkurang 1, id hilang |
| **Property 5** — Serialisasi round-trip | Generate array `Transaction[]` acak; assert `JSON.parse(JSON.stringify(arr))` ekuivalen |
| **Property 6** — Distribusi chart | Generate transaksi dengan kategori acak; assert jumlah `categoryTotals` = `total` |
| **Property 7** — Kategori tidak duplikat | Generate `categories[]` + kandidat nama baru; assert duplikat/nama kosong selalu ditolak |
| **Property 8** — Pengurutan tidak mengubah konten | Generate array transaksi + sortOrder acak; assert elemen id-set identik sebelum dan sesudah sort |
| **Property 9** — Budget exceeded akurat | Generate `categoryTotals` + `budgetLimits` acak; assert hasil `checkBudgetExceeded` tepat |
| **Property 10** — Ringkasan bulanan lengkap | Generate array transaksi lintas bulan acak; assert jumlah semua entri = total keseluruhan |

### Integration Tests

| Skenario | Metode |
|---|---|
| Halaman dimuat, data dari Local Storage terpulihkan | Simulasi `localStorage` mock + panggil `loadFromStorage()` → verifikasi state |
| Tambah transaksi → semua komponen UI terupdate | JSDOM / happy-dom + simulasi klik |
| Hapus transaksi → balance, chart, summary terupdate | JSDOM + simulasi klik hapus |
| Toggle dark mode → class `dark-mode` pada body | Simulasi klik toggle → assert `document.body.classList` |

### Catatan Performa

Requirement 11.3 (muat < 3 detik) dan 11.4 (update < 200ms) diverifikasi secara manual menggunakan Chrome DevTools Performance tab. Pengujian performa otomatis di luar cakupan unit/property test.
