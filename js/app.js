// Expense & Budget Visualizer — app logic

// ─── State Management ────────────────────────────────────────────────────────

const AppState = {
  transactions: [],                    // Transaction[]
  categories: ['Food', 'Transport', 'Fun'], // string[]
  budgetLimits: {},                    // Record<categoryName, number>
  theme: 'light',                      // 'light' | 'dark'
  sortOrder: 'none',                   // 'none' | 'amount-asc' | 'amount-desc'
  categoryFilter: '',
};

// Default values used as fallback when storage is empty or corrupt
const DEFAULT_STATE = {
  transactions: [],
  categories: ['Food', 'Transport', 'Fun'],
  budgetLimits: {},
  theme: 'light',
  sortOrder: 'none',
};

// ─── Local Storage Sync Layer ─────────────────────────────────────────────────

/**
 * Loads persisted data from Local Storage into AppState.
 * Each key is parsed independently with try/catch so a corrupt key
 * falls back to its default value without affecting the others.
 * Requirements: 5.3, 5.4, 10.5
 */
function loadFromStorage() {
  // ebt_transactions
  try {
    const raw = localStorage.getItem('ebt_transactions');
    AppState.transactions = raw !== null ? JSON.parse(raw) : DEFAULT_STATE.transactions;
  } catch {
    AppState.transactions = DEFAULT_STATE.transactions;
  }

  // ebt_categories
  try {
    const raw = localStorage.getItem('ebt_categories');
    AppState.categories = raw !== null ? JSON.parse(raw) : DEFAULT_STATE.categories;
  } catch {
    AppState.categories = DEFAULT_STATE.categories;
  }

  // ebt_budget_limits
  try {
    const raw = localStorage.getItem('ebt_budget_limits');
    AppState.budgetLimits = raw !== null ? JSON.parse(raw) : DEFAULT_STATE.budgetLimits;
  } catch {
    AppState.budgetLimits = DEFAULT_STATE.budgetLimits;
  }

  // ebt_theme
  try {
    const raw = localStorage.getItem('ebt_theme');
    AppState.theme = raw !== null ? JSON.parse(raw) : DEFAULT_STATE.theme;
  } catch {
    AppState.theme = DEFAULT_STATE.theme;
  }
}

/**
 * Persists the current AppState to Local Storage.
 * All four ebt_* keys are written as JSON strings on every call.
 * If the browser storage quota is exceeded, warns the user via console
 * and an on-page notification so data-in-memory is unaffected.
 * Requirements: 5.1, 5.2, 5.4, 6.3, 9.3, 10.4
 */
function syncToStorage() {
  const entries = [
    ['ebt_transactions', AppState.transactions],
    ['ebt_categories',   AppState.categories],
    ['ebt_budget_limits', AppState.budgetLimits],
    ['ebt_theme',        AppState.theme],
  ];

  for (const [key, value] of entries) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      if (err instanceof DOMException && (
        err.name === 'QuotaExceededError' ||
        err.name === 'NS_ERROR_DOM_QUOTA_REACHED'
      )) {
        console.warn(`[EBT] Local Storage quota exceeded while saving "${key}". Data is preserved in memory but not persisted.`, err);

        // Show a persistent on-page warning if not already visible
        let banner = document.getElementById('ebt-storage-warning');
        if (!banner) {
          banner = document.createElement('div');
          banner.id = 'ebt-storage-warning';
          banner.setAttribute('role', 'alert');
          banner.style.cssText = [
            'position:fixed', 'bottom:1rem', 'left:50%',
            'transform:translateX(-50%)',
            'background:#b91c1c', 'color:#fff',
            'padding:0.75rem 1.25rem', 'border-radius:0.5rem',
            'font-size:0.875rem', 'z-index:9999',
            'box-shadow:0 4px 12px rgba(0,0,0,0.3)',
          ].join(';');
          banner.textContent = 'Peringatan: penyimpanan lokal penuh. Data terbaru tidak dapat disimpan secara permanen.';

          const closeBtn = document.createElement('button');
          closeBtn.textContent = ' ✕';
          closeBtn.style.cssText = 'margin-left:0.75rem;background:transparent;border:none;color:#fff;cursor:pointer;font-size:1rem;';
          closeBtn.addEventListener('click', () => banner.remove());
          banner.appendChild(closeBtn);

          document.body.appendChild(banner);
        }
      } else {
        // Re-throw unexpected errors so they surface in the console
        console.error(`[EBT] Unexpected error while saving "${key}" to Local Storage:`, err);
      }
    }
  }
}

// ─── Central Render Coordinator ──────────────────────────────────────────────

/**
 * Re-renders every UI section from the current AppState.
 * Call this whenever state changes (add/delete transaction, update budget, etc.).
 *
 * Render order:
 *  1. Transaction list
 *  2. Balance display
 *  3. Category chart
 *  4. Monthly summary
 *  5. Budget inputs
 *  6. Budget indicators
 *
 * Requirements: 3.2, 3.3, 4.2, 4.3
 */
function renderAll() {
  renderTransactionList(AppState.transactions);
  renderBalanceDisplay(calculateTotal(AppState.transactions));
  renderChart(calculateCategoryTotals(AppState.transactions));
  renderMonthlySummary(groupByMonth(AppState.transactions));
  renderBudgetInputs(AppState.categories, AppState.budgetLimits);
  renderBudgetIndicators(checkBudgetExceeded(calculateCategoryTotals(AppState.transactions), AppState.budgetLimits));
}

/**
 * Populates the transaction category filter from the available categories.
 *
 * @param {string[]} categories - Category names from AppState
 */
function renderCategoryFilter(categories) {
  const filterEl = document.getElementById('category-filter');
  if (!filterEl) return;

  const selectedCategory = filterEl.value || AppState.categoryFilter;
  filterEl.innerHTML = '';

  const allOption = document.createElement('option');
  allOption.value = '';
  allOption.textContent = 'Semua Kategori';
  filterEl.appendChild(allOption);

  categories.forEach(function (category) {
    const option = document.createElement('option');
    option.value = category;
    option.textContent = category;
    filterEl.appendChild(option);
  });

  filterEl.value = categories.includes(selectedCategory) ? selectedCategory : '';
  AppState.categoryFilter = filterEl.value;
}

// ─── Form Validation ──────────────────────────────────────────────────────────

/**
 * Validates the add-transaction form inputs.
 *
 * @param {string} name     - Item name from #item-name input
 * @param {*}      amount   - Raw value from #amount input (string or number)
 * @param {string} category - Selected value from #category-select
 * @returns {{ valid: boolean, errors: string[] }}
 *
 * Requirements: 1.2, 1.3, 1.4
 */
function validateForm(name, amount, category) {
  const errors = [];

  // Requirement 1.2 — name must not be empty or whitespace-only
  if (typeof name !== 'string' || name.trim().length === 0) {
    errors.push('Nama item tidak boleh kosong.');
  }

  // Requirement 1.3 — amount must be a valid number greater than 0
  const parsedAmount = Number(amount);
  if (amount === '' || amount === null || amount === undefined || isNaN(parsedAmount) || parsedAmount <= 0) {
    errors.push('Jumlah harus berupa angka yang lebih besar dari 0.');
  }

  // Requirement 1.4 — category must be selected (non-empty string)
  if (typeof category !== 'string' || category.trim().length === 0) {
    errors.push('Kategori harus dipilih.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

// ─── Transaction Handler ──────────────────────────────────────────────────────

/**
 * Handles the add-transaction form submission.
 *
 * Reads values from #item-name, #amount, and #category-select, validates them
 * via validateForm(), and either shows inline error messages or creates a new
 * Transaction, persists it, re-renders the UI, and clears the form.
 *
 * Requirements: 1.3, 1.4, 1.5, 2.1, 5.1
 *
 * @param {Event} event - The form submit event
 */
function handleAddTransaction(event) {
  event.preventDefault();

  // Read raw values from DOM inputs
  const name     = (document.getElementById('item-name')?.value     ?? '').trim();
  const amount   = (document.getElementById('amount')?.value        ?? '').trim();
  const category = (document.getElementById('category-select')?.value ?? '').trim();

  // Validate — Req 1.3, 1.4
  const { valid, errors } = validateForm(name, amount, category);

  const errorEl = document.getElementById('error-message');

  if (!valid) {
    // Show joined error string — Req 1.5
    if (errorEl) {
      errorEl.textContent = errors.join(' ');
    }
    return;
  }

  // Clear any previous error message on success
  if (errorEl) {
    errorEl.textContent = '';
  }

  // Build Transaction object — Req 2.1
  const transaction = {
    id:       Date.now().toString(),
    name,
    amount:   parseFloat(amount),
    category,
    date:     new Date().toISOString(),
  };

  // Persist — Req 5.1
  AppState.transactions.push(transaction);
  syncToStorage();

  // Re-render if available (defined in a later task)
  typeof renderAll === 'function' && renderAll();

  // Reset form inputs
  typeof clearForm === 'function' && clearForm();
}

// ─── Form Reset ───────────────────────────────────────────────────────────────

/**
 * Resets all add-transaction form fields to their default/empty state.
 *
 * - Clears the item name text input
 * - Clears the amount number input
 * - Resets the category dropdown to its placeholder option (value = '')
 * - Clears any inline error message
 *
 * Requirements: 1.5
 */
function clearForm() {
  const itemNameEl      = document.getElementById('item-name');
  const amountEl        = document.getElementById('amount');
  const categorySelectEl = document.getElementById('category-select');
  const errorMessageEl  = document.getElementById('error-message');

  if (itemNameEl)       itemNameEl.value       = '';
  if (amountEl)         amountEl.value         = '';
  if (categorySelectEl) categorySelectEl.value = '';
  if (errorMessageEl)   errorMessageEl.textContent = '';
}

// ─── Custom Category Handler ──────────────────────────────────────────────────

/**
 * Handles adding a new custom category from the custom-category form.
 *
 * Reads the value from #custom-category-input, validates it (non-empty and
 * not a duplicate), then — if valid — appends it to AppState.categories,
 * adds a new <option> to #category-select, clears the input, and persists
 * via syncToStorage().
 *
 * Errors are displayed in #custom-category-error when present, falling back
 * to window.alert() when that element is absent.
 *
 * Requirements: 6.1, 6.2, 6.3, 6.4
 *
 * @param {Event} event - The click or submit event that triggered this handler
 */
function handleAddCustomCategory(event) {
  event.preventDefault();

  const inputEl  = document.getElementById('custom-category-input');
  const rawValue = inputEl ? inputEl.value : '';
  const name     = rawValue.trim();

  /**
   * Shows an error message in #custom-category-error if it exists, otherwise
   * falls back to alert().
   * @param {string} message
   */
  function showError(message) {
    const errorEl = document.getElementById('custom-category-error');
    if (errorEl) {
      errorEl.textContent = message;
    } else {
      alert(message);
    }
  }

  /** Clears any previously displayed error. */
  function clearError() {
    const errorEl = document.getElementById('custom-category-error');
    if (errorEl) errorEl.textContent = '';
  }

  // Requirement 6.1 — name must not be empty or whitespace-only
  if (name.length === 0) {
    showError('Nama kategori tidak boleh kosong.');
    return;
  }

  // Requirement 6.2 — name must not duplicate an existing category (case-insensitive)
  const lowerName = name.toLowerCase();
  const isDuplicate = AppState.categories.some(
    (cat) => cat.toLowerCase() === lowerName
  );
  if (isDuplicate) {
    showError('Kategori "' + name + '" sudah ada.');
    return;
  }

  // All validations passed — clear any stale error
  clearError();

  // Requirement 6.3 — add to AppState and persist
  AppState.categories.push(name);
  syncToStorage();

  // Requirement 6.4 — add <option> to #category-select
  const selectEl = document.getElementById('category-select');
  if (selectEl) {
    const option    = document.createElement('option');
    option.value    = name;
    option.textContent = name;
    selectEl.appendChild(option);
  }
  renderCategoryFilter(AppState.categories);

  // Clear the custom category input
  if (inputEl) inputEl.value = '';
}

// ─── Delete Transaction Handler ───────────────────────────────────────────────

/**
 * Removes a transaction from AppState by its id, then persists and re-renders.
 *
 * If no transaction with the given id exists the call is a no-op — the state
 * and storage are left unchanged and no error is thrown.
 *
 * Requirements: 2.3, 5.2
 *
 * @param {string} id - The id of the transaction to delete
 */
function handleDeleteTransaction(id) {
  const before = AppState.transactions.length;

  // Filter out the matching transaction (no-op when id is not found)
  AppState.transactions = AppState.transactions.filter(
    (transaction) => transaction.id !== id
  );

  // If nothing changed, nothing else to do
  if (AppState.transactions.length === before) {
    return;
  }

  // Persist the updated list — Req 5.2
  syncToStorage();

  // Re-render if the render layer is already loaded — Req 2.3
  typeof renderAll === 'function' && renderAll();
}

// ─── Sort Helper ──────────────────────────────────────────────────────────────

/**
 * Returns a sorted copy of the transactions array based on sortOrder.
 * The original array is never mutated.
 *
 * Supported sortOrder values:
 *   'none'         → original order (shallow copy)
 *   'amount-asc'   → smallest amount first
 *   'amount-desc'  → largest amount first
 * Requirements: 8.1, 8.2
 *
 * @param {Array}  transactions - Array of transaction objects
 * @param {string} sortOrder    - One of 'none' | 'amount-asc' | 'amount-desc'
 * @returns {Array} A new sorted (or copied) array
 */
function applySortOrder(transactions, sortOrder) {
  const copy = [...transactions];

  if (sortOrder === 'amount-asc') {
    copy.sort((a, b) => a.amount - b.amount);
  } else if (sortOrder === 'amount-desc') {
    copy.sort((a, b) => b.amount - a.amount);
  }
  // 'none' or unrecognised value → return the copy as-is

  return copy;
}

// ─── Transaction List Renderer ────────────────────────────────────────────────

/**
 * Formats a number as Indonesian Rupiah currency string.
 * Example: 50000 → "Rp 50.000"
 *
 * @param {number} amount
 * @returns {string}
 */
function formatRupiah(amount) {
  return 'Rp ' + amount.toLocaleString('id-ID');
}

/**
 * Renders the transaction list into #transaction-list.
 *
 * - Applies AppState.sortOrder via applySortOrder().
 * - Shows a placeholder message when the list is empty.
 * - Renders each transaction as a <li> with name, amount (Rupiah), category,
 *   and a "Hapus" button carrying data-id="<transaction.id>".
 * - Attaches a single delegated click listener on #transaction-list so that
 *   any "Hapus" button click calls handleDeleteTransaction(id).
 *   The listener is replaced on every render to prevent duplicate handlers.
 *
 * Requirements: 2.1, 2.2, 2.4, 8.3
 *
 * @param {Array} transactions - Array of Transaction objects from AppState
 */
function renderTransactionList(transactions) {
  const listEl = document.getElementById('transaction-list');
  if (!listEl) return;

  // Filter by category, then apply the selected sort order.
  const filtered = AppState.categoryFilter
    ? transactions.filter((transaction) => transaction.category === AppState.categoryFilter)
    : transactions;
  const sorted = applySortOrder(filtered, AppState.sortOrder);

  // Clear previous content
  listEl.innerHTML = '';

  if (sorted.length === 0) {
    // Empty state — Req 2.2
    const emptyItem = document.createElement('li');
    emptyItem.className = 'transaction-empty';
    emptyItem.textContent = AppState.categoryFilter
      ? 'Belum ada transaksi untuk kategori ini.'
      : 'Belum ada transaksi.';
    listEl.appendChild(emptyItem);
  } else {
    // Render each transaction — Req 2.1, 2.4
    sorted.forEach(function (transaction) {
      const li = document.createElement('li');
      li.className = 'transaction-item';
      li.dataset.id = transaction.id;

      const nameSpan = document.createElement('span');
      nameSpan.className = 'transaction-name';
      nameSpan.textContent = transaction.name;

      const amountSpan = document.createElement('span');
      amountSpan.className = 'transaction-amount';
      amountSpan.textContent = formatRupiah(transaction.amount);

      const categorySpan = document.createElement('span');
      categorySpan.className = 'transaction-category';
      categorySpan.textContent = transaction.category;

      const deleteBtn = document.createElement('button');
      deleteBtn.className = 'delete-btn';
      deleteBtn.type = 'button';
      deleteBtn.textContent = 'Hapus';
      deleteBtn.dataset.id = transaction.id;
      deleteBtn.setAttribute('aria-label', 'Hapus transaksi ' + transaction.name);

      li.appendChild(nameSpan);
      li.appendChild(amountSpan);
      li.appendChild(categorySpan);
      li.appendChild(deleteBtn);

      listEl.appendChild(li);
    });
  }

  // Event delegation — replace listener to prevent duplicates — Req 2.4
  // Clone the node to remove all previously attached listeners, then re-attach.
  const freshList = listEl.cloneNode(true);
  listEl.parentNode.replaceChild(freshList, listEl);

  freshList.addEventListener('click', function (event) {
    const btn = event.target.closest('.delete-btn');
    if (!btn) return;
    const id = btn.dataset.id;
    if (id) {
      handleDeleteTransaction(id);
    }
  });
}

// ─── Balance Display Component ────────────────────────────────────────────────

/**
 * Calculates the total of all transaction amounts.
 * Returns 0 when the array is empty.
 *
 * Requirements: 3.1, 3.2, 3.3, 3.4
 *
 * @param {Array} transactions - Array of Transaction objects
 * @returns {number} Sum of all amount values, or 0 for an empty array
 */
function calculateTotal(transactions) {
  if (!Array.isArray(transactions) || transactions.length === 0) {
    return 0;
  }
  return transactions.reduce(function (sum, transaction) {
    return sum + transaction.amount;
  }, 0);
}

/**
 * Updates the #balance-display element with the formatted Rupiah total.
 * Displays "Rp 0" when total is 0.
 *
 * Requirements: 3.1, 3.2, 3.3, 3.4
 *
 * @param {number} total - The total balance to display
 */
function renderBalanceDisplay(total) {
  const balanceEl = document.getElementById('balance-display');
  if (!balanceEl) return;

  balanceEl.textContent = total === 0 ? 'Rp 0' : formatRupiah(total);
}

// ─── Chart Component ──────────────────────────────────────────────────────────

/**
 * Calculates the total amount spent per unique category.
 *
 * Iterates over all transactions and accumulates each transaction's `amount`
 * into a bucket keyed by its `category`. Returns an empty object `{}` when the
 * input array is empty or contains no valid entries.
 *
 * Example output: { 'Food': 50000, 'Transport': 25000 }
 *
 * Property 6 invariant: the number of keys in the result equals the number of
 * unique categories present in the input, and the sum of all values equals
 * `calculateTotal(transactions)`.
 *
 * Requirements: 4.1, 4.4
 *
 * @param {Array} transactions - Array of Transaction objects
 * @returns {Record<string, number>} An object mapping category name → total amount
 */
function calculateCategoryTotals(transactions) {
  if (!Array.isArray(transactions) || transactions.length === 0) {
    return {};
  }

  return transactions.reduce(function (totals, transaction) {
    const category = transaction.category;
    if (totals[category] === undefined) {
      totals[category] = 0;
    }
    totals[category] += transaction.amount;
    return totals;
  }, {});
}

// ─── Chart Instance (global untuk destruksi/rekonstruksi) ─────────────────────

/** Menyimpan instance Chart.js aktif, atau null jika belum ada / sudah dihancurkan. */
let chartInstance = null;

/**
 * Menghancurkan instance Chart.js yang sedang aktif (jika ada) agar canvas bisa
 * dipakai ulang tanpa memunculkan error "Canvas is already in use".
 *
 * Setelah dipanggil, `chartInstance` selalu bernilai null.
 *
 * Requirements: 4.2, 4.3
 */
function destroyChart() {
  if (chartInstance !== null) {
    chartInstance.destroy();
    chartInstance = null;
  }
}

/**
 * Merender pie chart distribusi pengeluaran per kategori menggunakan Chart.js.
 *
 * Alur:
 * 1. Panggil destroyChart() untuk membersihkan instance sebelumnya.
 * 2. Ambil <canvas id="expense-chart"> dan #chart-empty-message.
 * 3a. Jika categoryTotals kosong → sembunyikan canvas, tampilkan pesan kosong, return.
 * 3b. Jika ada data → tampilkan canvas, sembunyikan pesan kosong, buat Chart baru.
 *
 * Jika global `Chart` tidak tersedia (CDN gagal dimuat), canvas disembunyikan dan
 * pesan fallback tetap ditampilkan tanpa melempar exception.
 *
 * Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6
 *
 * @param {Record<string, number>} categoryTotals - Objek hasil calculateCategoryTotals()
 */
function renderChart(categoryTotals) {
  // Langkah 1 — hancurkan chart lama terlebih dahulu
  destroyChart();

  const canvas   = document.getElementById('expense-chart');
  const emptyMsg = document.getElementById('chart-empty-message');

  // Langkah 3a — tidak ada data
  const hasData = categoryTotals !== null &&
                  typeof categoryTotals === 'object' &&
                  Object.keys(categoryTotals).length > 0;

  if (!hasData) {
    if (canvas)   canvas.hidden   = true;
    if (emptyMsg) emptyMsg.hidden = false;
    return;
  }

  // Langkah 3b — ada data
  if (canvas)   canvas.hidden   = false;
  if (emptyMsg) emptyMsg.hidden = true;

  // Pastikan Chart.js tersedia (dimuat via CDN)
  if (typeof Chart === 'undefined') {
    // Fallback: CDN gagal dimuat — sembunyikan canvas, tampilkan pesan
    if (canvas)   canvas.hidden   = true;
    if (emptyMsg) {
      emptyMsg.textContent = 'Grafik tidak dapat ditampilkan karena Chart.js belum dimuat.';
      emptyMsg.hidden = false;
    }
    return;
  }

  if (!canvas) return; // canvas tidak ada di DOM — abaikan

  const labels = Object.keys(categoryTotals);
  const values = Object.values(categoryTotals);
  const total  = values.reduce(function (sum, v) { return sum + v; }, 0);

  // Palet warna — cukup banyak untuk kategori default + kustom
  const COLORS = [
    '#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0',
    '#9966FF', '#FF9F40', '#C9CBCF', '#E7E9ED',
    '#7CFC00', '#FF4500', '#DA70D6', '#20B2AA',
  ];

  chartInstance = new Chart(canvas, {
    type: 'pie',
    data: {
      labels: labels,
      datasets: [{
        data: values,
        backgroundColor: labels.map(function (_label, i) {
          return COLORS[i % COLORS.length];
        }),
        borderColor: '#ffffff',
        borderWidth: 2,
      }],
    },
    options: {
      responsive: true,
      plugins: {
        // Requirement 4.5 — legenda kategori
        legend: {
          display: true,
          position: 'bottom',
          labels: {
            padding: 16,
            font: { size: 13 },
          },
        },
        // Requirement 4.6 — tooltip dengan persentase
        tooltip: {
          callbacks: {
            label: function (context) {
              const value      = context.parsed;
              const percentage = total > 0
                ? ((value / total) * 100).toFixed(1)
                : '0.0';
              return ' ' + context.label + ': ' + formatRupiah(value) + ' (' + percentage + '%)';
            },
          },
        },
      },
    },
  });
}

// ─── Monthly Summary ──────────────────────────────────────────────────────────

/**
 * Groups transactions by calendar month and sums the amounts within each month.
 *
 * The month key is derived from the ISO date string stored in `transaction.date`
 * by taking the first 7 characters (YYYY-MM).
 *
 * Returns an empty object when the input array is empty or contains no entries.
 *
 * Example:
 *   Input:  [{ date: '2024-11-05T...', amount: 50000 }, { date: '2024-11-20T...', amount: 25000 },
 *             { date: '2024-12-01T...', amount: 75000 }]
 *   Output: { '2024-11': 75000, '2024-12': 75000 }
 *
 * Requirements: 7.1, 7.2
 *
 * @param {Array} transactions - Array of Transaction objects from AppState
 * @returns {Record<string, number>} An object mapping 'YYYY-MM' → total amount
 */
function groupByMonth(transactions) {
  if (!Array.isArray(transactions) || transactions.length === 0) {
    return {};
  }

  return transactions.reduce(function (grouped, transaction) {
    // Extract YYYY-MM from ISO string, e.g. '2024-11-05T10:00:00.000Z' → '2024-11'
    const monthKey = transaction.date.slice(0, 7);

    if (grouped[monthKey] === undefined) {
      grouped[monthKey] = 0;
    }
    grouped[monthKey] += transaction.amount;

    return grouped;
  }, {});
}

/**
 * Renders the monthly expense summary into #monthly-summary.
 *
 * - Shows "Belum ada data bulanan." when `grouped` is empty.
 * - Otherwise renders a list (one item per month) showing the month in a
 *   human-readable Indonesian format ("November 2024") and its total in Rupiah.
 * - Only months that have at least one transaction are shown (enforced by the
 *   caller — groupByMonth() never creates zero-value keys).
 * - Months are sorted chronologically (oldest first).
 *
 * Requirements: 7.1, 7.2, 7.3
 *
 * @param {Record<string, number>} grouped - Result of groupByMonth()
 */
function renderMonthlySummary(grouped) {
  const container = document.getElementById('monthly-summary');
  if (!container) return;

  // Clear previous content
  container.innerHTML = '';

  const hasData = grouped !== null &&
                  typeof grouped === 'object' &&
                  Object.keys(grouped).length > 0;

  if (!hasData) {
    // Empty state — Req 7.3
    const emptyMsg = document.createElement('p');
    emptyMsg.className = 'monthly-summary-empty';
    emptyMsg.textContent = 'Belum ada data bulanan.';
    container.appendChild(emptyMsg);
    return;
  }

  // Sort month keys chronologically (string sort on YYYY-MM works correctly)
  const sortedKeys = Object.keys(grouped).sort();

  const list = document.createElement('ul');
  list.className = 'monthly-summary-list';

  sortedKeys.forEach(function (monthKey) {
    // Convert 'YYYY-MM' to a human-readable string, e.g. 'November 2024'
    // Append '-01' so the Date constructor can parse it reliably across browsers
    const date = new Date(monthKey + '-01');
    const label = date.toLocaleDateString('id-ID', { month: 'long', year: 'numeric' });

    const li = document.createElement('li');
    li.className = 'monthly-summary-item';

    const monthSpan = document.createElement('span');
    monthSpan.className = 'monthly-summary-month';
    monthSpan.textContent = label;

    const totalSpan = document.createElement('span');
    totalSpan.className = 'monthly-summary-total';
    totalSpan.textContent = formatRupiah(grouped[monthKey]);

    li.appendChild(monthSpan);
    li.appendChild(totalSpan);
    list.appendChild(li);
  });

  container.appendChild(list);
}

// ─── Budget Inputs Renderer ───────────────────────────────────────────────────

/**
 * Renders one numeric input per category into #budget-inputs.
 *
 * Each row contains:
 *   - A <label> with the category name
 *   - An <input type="number"> with:
 *       · placeholder "Contoh: 100000"
 *       · value pre-filled from budgetLimits[category] (or '' if not set)
 *       · data-category attribute for identification during events
 *
 * When categories is empty (or not an array), the section is hidden and a
 * fallback message is shown instead of rendering any input rows.
 *
 * Requirements: 9.1
 *
 * @param {string[]}              categories   - Array of category names from AppState
 * @param {Record<string,number>} budgetLimits - Current budget limits from AppState
 */
function renderBudgetInputs(categories, budgetLimits) {
  const container = document.getElementById('budget-inputs');
  if (!container) return;

  // Clear previous content
  container.innerHTML = '';

  const hasCategories = Array.isArray(categories) && categories.length > 0;

  if (!hasCategories) {
    // Empty state — hide section / show placeholder message
    const emptyMsg = document.createElement('p');
    emptyMsg.className = 'budget-inputs-empty';
    emptyMsg.textContent = 'Belum ada kategori. Tambahkan kategori terlebih dahulu.';
    container.appendChild(emptyMsg);
    return;
  }

  const limits = (budgetLimits !== null && typeof budgetLimits === 'object')
    ? budgetLimits
    : {};

  categories.forEach(function (category) {
    const row = document.createElement('div');
    row.className = 'budget-input-row';

    // Label — category name
    const label = document.createElement('label');
    label.className = 'budget-input-label';
    label.textContent = category;
    // Associate label with its input via a generated id
    const inputId = 'budget-input-' + category.replace(/\s+/g, '-').toLowerCase();
    label.htmlFor = inputId;

    // Numeric input
    const input = document.createElement('input');
    input.type = 'number';
    input.id = inputId;
    input.className = 'budget-input-field';
    input.placeholder = 'Contoh: 100000';
    input.min = '0';
    input.dataset.category = category;

    // Pre-fill from budgetLimits if a value exists for this category
    if (limits[category] !== undefined && limits[category] !== null) {
      input.value = limits[category];
    }

    row.appendChild(label);
    row.appendChild(input);
    container.appendChild(row);
  });
}

// ─── Budget Limit Handler ─────────────────────────────────────────────────────

/**
 * Sets or removes a budget limit for a given category.
 *
 * - Parses `value` as a float.
 * - If the parsed value is a positive number  → store it in AppState.budgetLimits[category].
 * - If the value is 0, NaN, or an empty string → remove the key from AppState.budgetLimits.
 * - Persists state to Local Storage and triggers a full re-render.
 *
 * Requirements: 9.1, 9.3
 *
 * @param {string}        category - The category name whose limit is being set
 * @param {string|number} value    - Raw input value (from an <input> element or direct call)
 */
function handleSetBudgetLimit(category, value) {
  const parsed = parseFloat(value);

  if (!isNaN(parsed) && parsed > 0) {
    // Valid positive number — save the limit
    AppState.budgetLimits[category] = parsed;
  } else {
    // Zero, empty, or invalid — remove the limit entirely
    delete AppState.budgetLimits[category];
  }

  syncToStorage();
  typeof renderAll === 'function' && renderAll();
}

// ─── Budget Exceeded Checker ──────────────────────────────────────────────────

/**
 * Returns an array of category names where spending has exceeded the set budget.
 *
 * Rules:
 * - Only categories that have a defined entry in `budgetLimits` are evaluated.
 * - A category is considered exceeded when `categoryTotals[cat] > budgetLimits[cat]`.
 * - Categories with no budget limit are ignored entirely.
 * - Returns an empty array when nothing is exceeded or when inputs are empty.
 *
 * Requirements: 9.2, 9.3, 9.4
 *
 * @param {Record<string, number>} categoryTotals  - Total spent per category (from calculateCategoryTotals)
 * @param {Record<string, number>} budgetLimits    - Budget limit per category (from AppState.budgetLimits)
 * @returns {string[]} Array of category names that have exceeded their budget limit
 */
function checkBudgetExceeded(categoryTotals, budgetLimits) {
  // Guard: return empty array for invalid inputs
  if (
    categoryTotals === null || typeof categoryTotals !== 'object' ||
    budgetLimits   === null || typeof budgetLimits   !== 'object'
  ) {
    return [];
  }

  const exceeded = [];

  // Iterate only over categories that have a budget limit defined
  for (const cat of Object.keys(budgetLimits)) {
    const limit = budgetLimits[cat];
    const total = categoryTotals[cat];

    // Skip if the category has no spending recorded (treat as 0, never exceeds)
    if (total === undefined) continue;

    if (total > limit) {
      exceeded.push(cat);
    }
  }

  return exceeded;
}

// ─── Budget Indicators Renderer ───────────────────────────────────────────────

/**
 * Applies visual `budget-exceeded` indicators across the UI based on exceeded categories.
 *
 * Two locations are updated:
 *
 * 1. **#budget-inputs** — For every `<input data-category>` found inside the
 *    container, the parent element (the row) receives `budget-exceeded` if the
 *    category is in `exceededCategories`, or has that class removed otherwise.
 *
 * 2. **#transaction-list** — For every `<li>` with `data-id`, the matching
 *    transaction's category is looked up from `AppState.transactions`. If that
 *    category is in `exceededCategories` the item gets `budget-exceeded`; if
 *    not, the class is removed.
 *
 * Requirements: 9.2, 9.3, 9.4
 *
 * @param {string[]} exceededCategories - Array of category names that exceeded budget
 */
function renderBudgetIndicators(exceededCategories) {
  const exceeded = Array.isArray(exceededCategories) ? exceededCategories : [];

  // ── 1. Budget input rows ──────────────────────────────────────────────────
  const budgetContainer = document.getElementById('budget-inputs');
  if (budgetContainer) {
    const inputs = budgetContainer.querySelectorAll('input[data-category]');
    inputs.forEach(function (input) {
      const category = input.dataset.category;
      const row = input.parentElement;
      if (!row) return;

      if (exceeded.includes(category)) {
        row.classList.add('budget-exceeded');
      } else {
        row.classList.remove('budget-exceeded');
      }
    });
  }

  // ── 2. Transaction list items ─────────────────────────────────────────────
  const transactionList = document.getElementById('transaction-list');
  if (transactionList) {
    const items = transactionList.querySelectorAll('li[data-id]');
    items.forEach(function (item) {
      const id = item.dataset.id;
      // Look up the transaction in state to find its category
      const transaction = AppState.transactions.find(function (t) { return t.id === id; });
      if (!transaction) return;

      if (exceeded.includes(transaction.category)) {
        item.classList.add('budget-exceeded');
      } else {
        item.classList.remove('budget-exceeded');
      }
    });
  }
}

// ─── Sort Change Handler ──────────────────────────────────────────────────────

/**
 * Handles a sort order change triggered by clicking one of the sort buttons.
 *
 * Steps:
 * 1. Update AppState.sortOrder to the given sortOrder value.
 * 2. Re-render the transaction list with the new sort order.
 * 3. Mark the matching sort button as active (remove 'active' from all
 *    .sort-btn elements first, then add it to the one whose data-sort
 *    attribute matches sortOrder).
 *
 * Requirements: 8.1, 8.2, 8.3, 8.4
 *
 * @param {string} sortOrder - One of 'none' | 'amount-asc' | 'amount-desc'
 */
function handleSortChange(sortOrder) {
  // Step 1 — persist the new sort preference in state
  AppState.sortOrder = sortOrder;

  // Step 2 — re-render the transaction list with the updated sort order
  renderTransactionList(AppState.transactions);

  // Step 3 — update active indicator on sort buttons
  const sortButtons = document.querySelectorAll('.sort-btn');
  sortButtons.forEach(function (btn) {
    if (btn.dataset.sort === sortOrder) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
}

/**
 * Updates the selected category filter and re-renders the transaction list.
 *
 * @param {string} category - Selected category, or an empty string for all
 */
function handleCategoryFilterChange(category) {
  AppState.categoryFilter = category;
  renderTransactionList(AppState.transactions);
}

// ─── Theme Functions ──────────────────────────────────────────────────────────

/**
 * Applies a theme to the UI by toggling the `dark-mode` class on <body>
 * and updating the text of the #theme-toggle button to reflect the active theme.
 *
 * - 'dark'  → adds class `dark-mode` to document.body; button shows "☀️ Light Mode"
 * - 'light' → removes class `dark-mode` from document.body; button shows "🌙 Dark Mode"
 *
 * Requirements: 10.1, 10.2, 10.3
 *
 * @param {'light'|'dark'} theme - The theme to apply
 */
function applyTheme(theme) {
  if (theme === 'dark') {
    document.body.classList.add('dark-mode');
  } else {
    document.body.classList.remove('dark-mode');
  }

  // Sync the checkbox toggle switch state
  const toggleCheckbox = document.getElementById('theme-toggle');
  if (toggleCheckbox) {
    toggleCheckbox.checked = (theme === 'dark');
    toggleCheckbox.setAttribute('aria-checked', theme === 'dark' ? 'true' : 'false');
  }
}

/**
 * Toggles the application theme between 'light' and 'dark'.
 *
 * Steps:
 * 1. Flip AppState.theme: 'light' → 'dark', 'dark' → 'light'.
 * 2. Apply the new theme via applyTheme().
 * 3. Persist the updated state to Local Storage via syncToStorage().
 *
 * Requirements: 10.1, 10.2, 10.3, 10.4
 */
function handleThemeToggle() {
  AppState.theme = AppState.theme === 'light' ? 'dark' : 'light';
  applyTheme(AppState.theme);
  syncToStorage();
}

// ─── Event Listeners Setup ────────────────────────────────────────────────────

/**
 * Pasang semua event listener UI secara defensive (cek elemen ada sebelum pasang).
 *
 * Listener yang dipasang:
 *   1. #add-btn          → click → handleAddTransaction(event)
 *   2. #add-category-btn → click → handleAddCustomCategory(event)
 *   3. .sort-btn (semua) → click → handleSortChange(btn.dataset.sort)
 *   4. #theme-toggle     → click → handleThemeToggle()
 *   5. #budget-inputs    → change (delegasi) → handleSetBudgetLimit jika target adalah input[data-category]
 *
 * CATATAN: listener delegasi hapus pada #transaction-list TIDAK dipasang di sini
 * karena renderTransactionList() sudah memasangnya ulang di setiap render
 * via teknik clone-replace untuk mencegah duplikasi handler.
 *
 * Requirements: 1.5, 2.3, 8.3, 10.1
 */
function attachEventListeners() {
  // 1. Tambah transaksi
  const addBtn = document.getElementById('add-btn');
  if (addBtn) {
    addBtn.addEventListener('click', function (event) {
      handleAddTransaction(event);
    });
  }

  // 2. Tambah kategori kustom
  const addCategoryBtn = document.getElementById('add-category-btn');
  if (addCategoryBtn) {
    addCategoryBtn.addEventListener('click', function (event) {
      handleAddCustomCategory(event);
    });
  }

  // 3. Sort buttons — pasang satu listener per tombol
  const sortButtons = document.querySelectorAll('.sort-btn');
  sortButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      handleSortChange(btn.dataset.sort);
    });
  });

  // 3a. Category filter
  const categoryFilter = document.getElementById('category-filter');
  if (categoryFilter) {
    categoryFilter.addEventListener('change', function () {
      handleCategoryFilterChange(categoryFilter.value);
    });
  }

  // 4. Theme toggle (checkbox switch)
  const themeToggleBtn = document.getElementById('theme-toggle');
  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('change', function () {
      handleThemeToggle();
    });
  }

  // 5. Budget inputs — event delegation untuk input[data-category] di dalam #budget-inputs
  const budgetInputsContainer = document.getElementById('budget-inputs');
  if (budgetInputsContainer) {
    budgetInputsContainer.addEventListener('change', function (event) {
      const target = event.target;
      if (target && target.matches('input[data-category]')) {
        handleSetBudgetLimit(target.dataset.category, target.value);
      }
    });
  }
}

// ─── App Initialisation ───────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', function () {
  // Load persisted state from Local Storage — Req 5.3, 10.5
  loadFromStorage();

  // Sync #category-select dropdown with AppState.categories (including custom ones) — Req 6.3
  const categorySelect = document.getElementById('category-select');
  if (categorySelect) {
    // Collect values already present in the dropdown (the placeholder + any hardcoded options)
    const existingValues = Array.from(categorySelect.options).map(function (opt) {
      return opt.value;
    });

    AppState.categories.forEach(function (cat) {
      // Only add an <option> if it isn't already in the dropdown
      if (!existingValues.includes(cat)) {
        const option = document.createElement('option');
        option.value = cat;
        option.textContent = cat;
        categorySelect.appendChild(option);
      }
    });
  }
  renderCategoryFilter(AppState.categories);

  // Apply saved theme before first render to avoid flash of unstyled content — Req 10.5
  applyTheme(AppState.theme);

  // Attach all UI event listeners
  attachEventListeners();

  // Initial render from loaded state
  renderAll();
});
