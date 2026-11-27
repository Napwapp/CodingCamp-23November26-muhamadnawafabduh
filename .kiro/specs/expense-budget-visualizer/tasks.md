# Implementation Plan: Expense & Budget Visualizer

## Overview

Implementasi aplikasi web berbasis HTML, CSS, dan Vanilla JavaScript murni. Tiga file saja: `index.html` (root), `css/style.css`, `js/app.js`. Chart.js dimuat via CDN. Data disimpan di browser Local Storage. Tidak ada build tools, Node.js, atau testing framework.

## Tasks

- [x] 1. Buat struktur file dan HTML dasar
  - Buat direktori `css/` dan `js/` di root proyek
  - Buat `index.html` dengan struktur layout dashboard dua kolom:
    - `<main class="dashboard">` sebagai container utama
    - `<section class="card card--balance">` — Total Pengeluaran (full-width)
    - `<div class="dashboard__content">` — wrapper dua kolom
      - `<div class="dashboard__left">` — kolom kiri berisi:
        - `<section id="form-section">` — form input (`#item-name`, `#amount`, `#category-select`, `#add-btn`, `#error-message`)
        - `<section id="custom-category-section">` — tambah kategori (`#custom-category-input`, `#add-category-btn`)
        - `<section id="budget-section">` — batas anggaran (`#budget-inputs`)
        - `<section id="sort-section">` — tombol sort (`.sort-btn`)
        - `<section id="transaction-section">` — daftar transaksi (`#transaction-list`)
      - `<div class="dashboard__right">` — kolom kanan (sticky di tablet/desktop) berisi:
        - `<section id="chart-section">` — pie chart (`<canvas id="expense-chart">`, `#chart-empty-message`)
        - `<section id="monthly-summary-section">` — ringkasan bulanan (`#monthly-summary`)
  - Muat Chart.js dari CDN dan `js/app.js` di akhir `<body>`
  - Buat `css/style.css` dan tautkan ke `index.html`
  - _Requirements: 11.2, 12.1, 12.2, 12.3_

- [x] 2. Implementasi AppState dan Local Storage
  - [x] 2.1 Definisikan objek `AppState` dengan field `transactions`, `categories`, `budgetLimits`, `theme`, `sortOrder` beserta nilai default
    - _Requirements: 1.6_
  - [x] 2.2 Implementasikan `loadFromStorage()` — baca kunci `ebt_*` dari Local Storage, parse JSON dengan try/catch, fallback ke default
    - _Requirements: 5.3, 5.4, 10.5_
  - [x] 2.3 Implementasikan `syncToStorage()` — tulis AppState ke Local Storage; tangani QuotaExceededError
    - _Requirements: 5.1, 5.2, 5.4_

- [x] 3. Implementasi validasi form dan penambahan transaksi
  - [x] 3.1 Implementasikan `validateForm(name, amount, category)` — kembalikan `{ valid, errors }`; tolak nama kosong, amount <= 0, kategori tidak dipilih
    - _Requirements: 1.2, 1.3, 1.4_
  - [x] 3.2 Implementasikan `handleAddTransaction(event)` — validasi form, buat objek Transaction baru (id unik, date ISO), push ke AppState, panggil syncToStorage() dan renderAll(), tampilkan error jika invalid
    - _Requirements: 1.3, 1.4, 1.5, 2.1, 5.1_
  - [x] 3.3 Implementasikan `clearForm()` — kosongkan `#item-name`, `#amount`, reset `#category-select`, hapus `#error-message`
    - _Requirements: 1.5_
  - [x] 3.4 Implementasikan `handleAddCustomCategory(event)` — validasi tidak kosong/duplikat (case-insensitive), push ke AppState.categories, update dropdown, panggil syncToStorage()
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

- [x] 4. Implementasi Transaction List dan Balance Display
  - [x] 4.1 Implementasikan `handleDeleteTransaction(id)` — filter AppState.transactions, panggil syncToStorage() dan renderAll()
    - _Requirements: 2.3, 5.2_
  - [x] 4.2 Implementasikan `applySortOrder(transactions, sortOrder)` — kembalikan salinan array terurut (amount-asc, amount-desc, category-asc); kembalikan array asli jika 'none'
    - _Requirements: 8.1, 8.2_
  - [x] 4.3 Implementasikan `renderTransactionList(transactions)` — render ulang `#transaction-list`; tampilkan nama, jumlah, kategori, tombol hapus per item; pesan kosong jika array kosong; terapkan applySortOrder sebelum render
    - _Requirements: 2.1, 2.2, 2.4, 8.3_
  - [x] 4.4 Implementasikan `calculateTotal(transactions)` dan `renderBalanceDisplay(total)` — jumlahkan amount; update `#balance-display`; tampilkan 0 jika kosong
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

- [x] 5. Implementasi Chart
  - [x] 5.1 Implementasikan `calculateCategoryTotals(transactions)` — kembalikan objek `{ kategori: totalAmount }` untuk setiap kategori unik
    - _Requirements: 4.1, 4.4_
  - [x] 5.2 Implementasikan `destroyChart()` dan `renderChart(categoryTotals)` — hancurkan instance Chart.js lama, buat pie chart baru di `<canvas id="expense-chart">` dengan label dan legenda; tampilkan pesan fallback jika data kosong
    - _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

- [x] 6. Implementasi Monthly Summary dan Budget Limit
  - [x] 6.1 Implementasikan `groupByMonth(transactions)` dan `renderMonthlySummary(grouped)` — kelompokkan total pengeluaran per bulan (YYYY-MM); render daftar di `#monthly-summary`; hanya tampilkan bulan yang punya transaksi
    - _Requirements: 7.1, 7.2, 7.3_
  - [x] 6.2 Implementasikan `renderBudgetInputs(categories, budgetLimits)` — render satu input numerik per kategori di `#budget-inputs`; isi nilai awal dari AppState.budgetLimits
    - _Requirements: 9.1_
  - [x] 6.3 Implementasikan `handleSetBudgetLimit(category, value)` — simpan ke AppState.budgetLimits, panggil syncToStorage() dan renderAll()
    - _Requirements: 9.1, 9.3_
  - [x] 6.4 Implementasikan `checkBudgetExceeded(categoryTotals, budgetLimits)` dan `renderBudgetIndicators(exceededCategories)` — deteksi kategori melebihi limit; tambah/hapus class CSS peringatan pada elemen terkait
    - _Requirements: 9.2, 9.3, 9.4_

- [x] 7. Implementasi Sort Control dan Theme Toggle
  - [x] 7.1 Implementasikan `handleSortChange(sortOrder)` — update AppState.sortOrder, panggil renderTransactionList; pasang event listener pada semua `.sort-btn`
    - _Requirements: 8.1, 8.2, 8.3, 8.4_
  - [x] 7.2 Implementasikan `handleThemeToggle()` dan `applyTheme(theme)` — toggle AppState.theme antara 'light' dan 'dark'; tambah/hapus class `dark-mode` pada `<body>`; panggil syncToStorage()
    - _Requirements: 10.1, 10.2, 10.3, 10.4_

- [x] 8. Implementasi renderAll() dan inisialisasi aplikasi
  - [x] 8.1 Implementasikan `renderAll()` — panggil berurutan: renderTransactionList, renderBalanceDisplay, renderChart, renderMonthlySummary, renderBudgetInputs, renderBudgetIndicators
    - _Requirements: 3.2, 3.3, 4.2, 4.3_
  - [x] 8.2 Pasang semua event listener — `#add-btn` ke handleAddTransaction, `#add-category-btn` ke handleAddCustomCategory, delegasi event di `#transaction-list` ke handleDeleteTransaction, `.sort-btn` ke handleSortChange, `#theme-toggle` ke handleThemeToggle, input budget ke handleSetBudgetLimit
    - _Requirements: 1.5, 2.3, 8.3, 10.1_
  - [x] 8.3 Inisialisasi aplikasi saat DOMContentLoaded — panggil loadFromStorage(), isi dropdown kategori dari AppState.categories, panggil applyTheme(AppState.theme), panggil renderAll()
    - _Requirements: 5.3, 6.3, 10.5_

- [x] 9. Implementasi CSS lengkap dan responsivitas
  - Tulis `css/style.css` dengan layout responsif:
    - Mobile (<640px): 1 kolom, semua card bertumpuk vertikal
    - Tablet (≥640px): 2 kolom (55/45), kolom kanan (chart + ringkasan) sticky di bawah header (`top: 4.5rem`)
    - Desktop (≥1024px): 2 kolom (50/50), kolom kanan sticky (`top: 5rem`), max-width 1280px
  - Struktur layout menggunakan Flexbox: `dashboard__content` sebagai flex row, `dashboard__left` dan `dashboard__right` sebagai flex column children
  - `dashboard__right` mendapat `position: sticky` dan `align-self: flex-start` pada breakpoint tablet/desktop agar tetap terlihat saat user scroll kolom kiri
  - Implementasikan CSS custom properties untuk palet warna light/dark mode; class `dark-mode` pada `<body>` mengganti variabel warna seluruh UI
  - Styling semua komponen: header (sticky top), form, balance display, transaction list (scrollable), chart section, monthly summary, budget section, sort controls, footer
  - Pastikan `#transaction-list` mendukung scroll vertikal
  - _Requirements: 2.2, 10.2, 10.3, 11.1_

## Notes

- Proyek ini murni HTML, CSS, dan Vanilla JavaScript — tidak ada Node.js, npm, build tools, atau testing framework
- Tiga file utama: `index.html`, `css/style.css`, `js/app.js`
- Chart.js dimuat via CDN (tidak perlu install)
- Data disimpan di browser Local Storage menggunakan kunci `ebt_transactions`, `ebt_categories`, `ebt_budget_limits`, `ebt_theme`

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3"] },
    { "id": 2, "tasks": ["3.1"] },
    { "id": 3, "tasks": ["3.2", "3.3", "3.4"] },
    { "id": 4, "tasks": ["4.1", "4.2"] },
    { "id": 5, "tasks": ["4.3", "4.4"] },
    { "id": 6, "tasks": ["5.1"] },
    { "id": 7, "tasks": ["5.2"] },
    { "id": 8, "tasks": ["6.1", "6.2"] },
    { "id": 9, "tasks": ["6.3", "6.4"] },
    { "id": 10, "tasks": ["7.1", "7.2"] },
    { "id": 11, "tasks": ["8.1"] },
    { "id": 12, "tasks": ["8.2", "8.3"] },
    { "id": 13, "tasks": ["9"] }
  ]
}
```
