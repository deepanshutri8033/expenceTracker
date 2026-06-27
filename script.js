document.addEventListener('DOMContentLoaded', () => {
    // 1. App State
    let transactions = [];
    let budgetLimit = 50000;
    let activeType = 'income'; // default mode for form
    let editingTxId = null; // Tracks transaction currently being edited
    let expenseChartInstance = null; // Chart.js instance reference

    // Category mappings (loaded from localStorage or default)
    let categories = {
        income: ['Salary', 'Investments', 'Freelance', 'Gifts', 'Other'],
        expense: ['Food', 'Rent', 'Entertainment', 'Utilities', 'Transportation', 'Shopping', 'Other']
    };

    // Category visual color mappings for breakdown
    const categoryColors = {
        'Salary': '#10b981',        // Emerald
        'Investments': '#3b82f6',   // Blue
        'Freelance': '#06b6d4',     // Cyan
        'Gifts': '#a855f7',         // Purple
        'Food': '#38bdf8',          // Light Blue
        'Rent': '#f43f5e',          // Rose
        'Entertainment': '#c084fc', // Light Purple
        'Utilities': '#fb923c',     // Orange
        'Transportation': '#facc15',// Yellow
        'Shopping': '#ec4899',      // Pink
        'Other': '#94a3b8'          // Slate
    };

    // Returns custom color or hashes name to standard HSL values for custom categories
    const getCategoryColor = (cat) => {
        if (categoryColors[cat]) return categoryColors[cat];
        let hash = 0;
        for (let i = 0; i < cat.length; i++) {
            hash = cat.charCodeAt(i) + ((hash << 5) - hash);
        }
        const h = Math.abs(hash) % 360;
        return `hsl(${h}, 70%, 55%)`;
    };

    // DOM Elements
    const body = document.body;
    const themeToggle = document.getElementById('theme-toggle');
    const tabIncome = document.getElementById('tab-income');
    const tabExpense = document.getElementById('tab-expense');
    const transactionForm = document.getElementById('transaction-form');
    const txDescription = document.getElementById('tx-description');
    const txAmount = document.getElementById('tx-amount');
    const txCategory = document.getElementById('tx-category');
    const txDate = document.getElementById('tx-date');
    const txPayment = document.getElementById('tx-payment');
    const btnCancelEdit = document.getElementById('btn-cancel-edit');
    
    // Stats Displays
    const totalIncomeEl = document.getElementById('total-income');
    const totalExpensesEl = document.getElementById('total-expenses');
    const totalBalanceEl = document.getElementById('total-balance');

    // Chart & Breakdown Elements
    const chartEmpty = document.getElementById('chart-empty');
    const chartWrapper = document.getElementById('chart-wrapper');
    const chartTotalLabel = document.getElementById('chart-total-label');
    const breakdownList = document.getElementById('breakdown-list');
    
    // Budget Progress Elements
    const budgetBadge = document.getElementById('budget-badge');
    const budgetPercentageText = document.getElementById('budget-percentage-text');
    const budgetProgressBar = document.getElementById('budget-progress-bar');
    const budgetSpentText = document.getElementById('budget-spent-text');
    const budgetLimitVal = document.getElementById('budget-limit-val');
    
    // Budget Modal Elements
    const btnEditBudget = document.getElementById('btn-edit-budget');
    const budgetModal = document.getElementById('budget-modal');
    const budgetInput = document.getElementById('budget-input');
    const btnCloseModal = document.getElementById('btn-close-modal');
    const btnCancelBudget = document.getElementById('btn-cancel-budget');
    const btnSaveBudget = document.getElementById('btn-save-budget');

    // Settings category manager & data management selectors
    const settingsCategoryList = document.getElementById('settings-category-list');
    const settingsCatIncomeBtn = document.getElementById('settings-cat-income-btn');
    const settingsCatExpenseBtn = document.getElementById('settings-cat-expense-btn');
    const newCategoryInput = document.getElementById('new-category-input');
    const btnAddCategory = document.getElementById('btn-add-category');
    const newCatError = document.getElementById('new-cat-error');
    const btnResetDemo = document.getElementById('btn-reset-demo');
    const btnClearAll = document.getElementById('btn-clear-all');
    let settingsCatType = 'income'; // Tracks category tab inside settings modal

    // History Table & Filters
    const searchInput = document.getElementById('search-input');
    const filterType = document.getElementById('filter-type');
    const filterCategory = document.getElementById('filter-category');
    const btnExport = document.getElementById('btn-export');
    const tableBody = document.getElementById('table-body');
    const tableContainer = document.getElementById('table-container');
    const tableEmptyState = document.getElementById('table-empty-state');

    // Advanced Filters & Sorting DOM Elements
    const sortBy = document.getElementById('sort-by');
    const btnToggleFilters = document.getElementById('btn-toggle-filters');
    const advancedFiltersPanel = document.getElementById('advanced-filters-panel');
    const filterStartDate = document.getElementById('filter-start-date');
    const filterEndDate = document.getElementById('filter-end-date');
    const filterMinAmount = document.getElementById('filter-min-amount');
    const filterMaxAmount = document.getElementById('filter-max-amount');
    const btnResetFilters = document.getElementById('btn-reset-filters');
    const btnExportPDF = document.getElementById('btn-export-pdf');
    const btnExportExcel = document.getElementById('btn-export-excel');
    const inputImportExcel = document.getElementById('input-import-excel');
    const toastContainer = document.getElementById('toast-container');

    // ── Toast Notification Utility ────────────────────────────────────────────
    const ICONS = {
        success: `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>`,
        error:   `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`,
        info:    `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
        warning: `<svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>`
    };

    const showToast = (message, type = 'info', duration = 3500) => {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `${ICONS[type] || ICONS.info}<span>${message}</span>`;
        toastContainer.appendChild(toast);
        setTimeout(() => {
            toast.classList.add('hide-toast');
            toast.addEventListener('animationend', () => toast.remove(), { once: true });
        }, duration);
    };

    // 2. Load Data from Local Storage & Initial Setup
    const loadState = () => {
        const storedTx = localStorage.getItem('et_transactions');
        const storedBudget = localStorage.getItem('et_budget_limit');
        const storedCats = localStorage.getItem('et_categories');
        
        if (storedBudget) {
            budgetLimit = parseFloat(storedBudget);
        }
        
        if (storedCats) {
            categories = JSON.parse(storedCats);
        } else {
            localStorage.setItem('et_categories', JSON.stringify(categories));
        }
        
        if (storedTx) {
            transactions = JSON.parse(storedTx);
        } else {
            // Seed Mock Data on very first load so the app looks complete
            seedMockData();
        }
    };

    const seedMockData = () => {
        const today = new Date();
        const ydy = new Date();
        ydy.setDate(today.getDate() - 1);
        const twoDaysAgo = new Date();
        twoDaysAgo.setDate(today.getDate() - 2);

        transactions = [
            {
                id: 'seed-1',
                description: 'Monthly Salary',
                amount: 75000,
                type: 'income',
                category: 'Salary',
                date: twoDaysAgo.toISOString().split('T')[0]
            },
            {
                id: 'seed-2',
                description: 'Apartment Rent',
                amount: 15000,
                type: 'expense',
                category: 'Rent',
                date: ydy.toISOString().split('T')[0]
            },
            {
                id: 'seed-3',
                description: 'Groceries Store',
                amount: 2450.50,
                type: 'expense',
                category: 'Food',
                date: today.toISOString().split('T')[0]
            },
            {
                id: 'seed-4',
                description: 'Electricity Bill',
                amount: 1800,
                type: 'expense',
                category: 'Utilities',
                date: today.toISOString().split('T')[0]
            },
            {
                id: 'seed-5',
                description: 'Freelance Design Work',
                amount: 8500,
                type: 'income',
                category: 'Freelance',
                date: today.toISOString().split('T')[0]
            },
            {
                id: 'seed-6',
                description: 'Cinema Tickets',
                amount: 600,
                type: 'expense',
                category: 'Entertainment',
                date: today.toISOString().split('T')[0]
            }
        ];
        saveTransactions();
    };

    const saveTransactions = () => {
        localStorage.setItem('et_transactions', JSON.stringify(transactions));
    };

    const saveBudget = () => {
        localStorage.setItem('et_budget_limit', budgetLimit.toString());
    };

    // Formatter utility
    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            minimumFractionDigits: 2
        }).format(amount);
    };

    // 3. Render Form Categories dynamically
    const updateFormCategories = () => {
        txCategory.innerHTML = '<option value="" disabled selected>Select category</option>';
        categories[activeType].forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat;
            opt.textContent = cat;
            txCategory.appendChild(opt);
        });
    };

    // Render Filter Categories list (History section)
    const updateFilterCategories = () => {
        // Collect all categories (both income & expense)
        const allCats = [...categories.income, ...categories.expense];
        
        // Remove duplicates and keep it clean
        const uniqueCats = [...new Set(allCats)];
        
        // Save current selected value if any
        const currentSelection = filterCategory.value;
        
        filterCategory.innerHTML = '<option value="all">All Categories</option>';
        uniqueCats.forEach(cat => {
            const opt = document.createElement('option');
            opt.value = cat.toLowerCase();
            opt.textContent = cat;
            filterCategory.appendChild(opt);
        });

        // Restore selection if it still exists
        if (uniqueCats.map(c => c.toLowerCase()).includes(currentSelection)) {
            filterCategory.value = currentSelection;
        }
    };

    // Switch active transaction type (Income vs Expense tabs)
    const setFormMode = (type) => {
        activeType = type;
        
        if (type === 'income') {
            tabIncome.classList.add('active');
            tabExpense.classList.remove('active');
            transactionForm.classList.add('income-mode');
            transactionForm.classList.remove('expense-mode');
        } else {
            tabIncome.classList.remove('active');
            tabExpense.classList.add('active');
            transactionForm.classList.remove('income-mode');
            transactionForm.classList.add('expense-mode');
        }

        // Reset errors and fields
        resetFormErrors();
        updateFormCategories();
    };

    const resetFormErrors = () => {
        document.querySelectorAll('.form-group').forEach(group => {
            group.classList.remove('invalid');
        });
    };

    // 4. Calculations and Dashboard Render
    const updateDashboard = () => {
        let totalIncome = 0;
        let totalExpenses = 0;
        const expensesByCategory = {};

        // Calculate Sums
        transactions.forEach(tx => {
            const amt = parseFloat(tx.amount);
            if (tx.type === 'income') {
                totalIncome += amt;
            } else {
                totalExpenses += amt;
                expensesByCategory[tx.category] = (expensesByCategory[tx.category] || 0) + amt;
            }
        });

        const totalBalance = totalIncome - totalExpenses;

        // Update Stats Cards
        totalIncomeEl.textContent = formatCurrency(totalIncome);
        totalExpensesEl.textContent = formatCurrency(totalExpenses);
        totalBalanceEl.textContent = formatCurrency(totalBalance);
        
        // Update Balance Card Colors depending on negative balance
        const balanceCardValue = document.getElementById('total-balance');
        if (totalBalance < 0) {
            balanceCardValue.style.color = 'var(--color-expense)';
        } else {
            balanceCardValue.style.color = 'var(--color-balance)';
        }

        // Update Monthly Budget Limit labels
        budgetLimitVal.textContent = formatCurrency(budgetLimit).replace(/\.00$/, '');
        budgetSpentText.textContent = `${formatCurrency(totalExpenses)} spent`;

        // Update Budget Progress Bar
        const progressPercent = Math.min((totalExpenses / budgetLimit) * 100, 100);
        budgetProgressBar.style.width = `${progressPercent}%`;
        budgetPercentageText.textContent = `${Math.round(progressPercent)}%`;

        // Adjust progress bar colors and status badges
        budgetProgressBar.className = 'progress-bar-fill';
        if (totalExpenses >= budgetLimit) {
            budgetProgressBar.classList.add('danger');
            budgetBadge.textContent = 'Budget Exceeded';
            budgetBadge.className = 'badge badge-danger';
        } else if (progressPercent >= 75) {
            budgetProgressBar.classList.add('warning');
            budgetBadge.textContent = 'Approaching Limit';
            budgetBadge.className = 'badge badge-danger'; // yellow / amber range
            budgetBadge.style.backgroundColor = 'rgba(245, 158, 11, 0.12)';
            budgetBadge.style.color = '#d97706';
        } else {
            budgetBadge.textContent = 'Within Budget';
            budgetBadge.className = 'badge badge-success';
            budgetBadge.style.backgroundColor = '';
            budgetBadge.style.color = '';
        }

        // Calculate & Update Financial Insights (Savings Rate & Daily Burn Rate)
        const savingsRateValEl = document.getElementById('savings-rate-val');
        const savingsRateSubEl = document.getElementById('savings-rate-sub');
        const savingsProgressBar = document.getElementById('savings-progress-bar');
        
        if (totalIncome > 0) {
            const netSavings = totalIncome - totalExpenses;
            const savingsRate = netSavings > 0 ? (netSavings / totalIncome) * 100 : 0;
            
            savingsRateValEl.textContent = `${Math.round(savingsRate)}%`;
            savingsRateSubEl.textContent = `${formatCurrency(netSavings).replace(/\.00$/, '')} saved of ${formatCurrency(totalIncome).replace(/\.00$/, '')}`;
            savingsProgressBar.style.width = `${Math.min(savingsRate, 100)}%`;
        } else {
            savingsRateValEl.textContent = '0%';
            savingsRateSubEl.textContent = 'No income logged this period';
            savingsProgressBar.style.width = '0%';
        }

        const burnRateValEl = document.getElementById('burn-rate-val');
        const burnRateSubEl = document.getElementById('burn-rate-sub');
        
        const now = new Date();
        const currentYear = now.getFullYear();
        const currentMonth = now.getMonth(); // 0-indexed
        
        // Filter expenses in the current month
        const currentMonthExpenses = transactions.filter(tx => {
            if (tx.type !== 'expense') return false;
            const txDateObj = new Date(tx.date);
            return txDateObj.getFullYear() === currentYear && txDateObj.getMonth() === currentMonth;
        });
        
        const monthlyExpenseSum = currentMonthExpenses.reduce((sum, tx) => sum + parseFloat(tx.amount), 0);
        const daysElapsed = now.getDate();
        const dailyBurnRate = monthlyExpenseSum / daysElapsed;
        
        burnRateValEl.textContent = formatCurrency(dailyBurnRate).replace(/\.00$/, '');
        const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
        burnRateSubEl.textContent = `Average daily spend in ${monthNames[currentMonth]} (${daysElapsed} day${daysElapsed > 1 ? 's' : ''})`;

        // Render Donut Chart
        renderDonutChart(totalExpenses, expensesByCategory);
    };

    // Render Custom SVG Donut Chart
    // Render Custom Chart.js Donut Chart
    const renderDonutChart = (totalExpenses, expensesByCategory) => {
        if (totalExpenses === 0) {
            chartEmpty.classList.remove('hide');
            chartWrapper.classList.add('hide');
            breakdownList.innerHTML = '';
            if (expenseChartInstance) {
                expenseChartInstance.destroy();
                expenseChartInstance = null;
            }
            return;
        }

        chartEmpty.classList.add('hide');
        chartWrapper.classList.remove('hide');

        // Draw segments in donut
        chartTotalLabel.textContent = formatCurrency(totalExpenses).replace(/\.00$/, '');

        // Sort categories by expenditure (highest first)
        const sortedCategories = Object.entries(expensesByCategory).sort((a, b) => b[1] - a[1]);

        breakdownList.innerHTML = '';
        const labels = [];
        const data = [];
        const backgroundColor = [];

        sortedCategories.forEach(([category, amount]) => {
            const percentage = (amount / totalExpenses) * 100;
            const color = getCategoryColor(category);

            labels.push(category);
            data.push(amount);
            backgroundColor.push(color);

            // Add Legend Card in List
            const item = document.createElement('div');
            item.className = 'breakdown-item';
            item.innerHTML = `
                <div class="breakdown-left">
                    <span class="category-indicator" style="background-color: ${color}"></span>
                    <span class="breakdown-name">${category}</span>
                </div>
                <div class="breakdown-right">
                    <span class="breakdown-value">${formatCurrency(amount).replace(/\.00$/, '')}</span>
                    <span class="breakdown-pct">${Math.round(percentage)}%</span>
                </div>
            `;
            breakdownList.appendChild(item);
        });

        // Initialize or update Chart.js donut
        const canvas = document.getElementById('expense-chart');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        
        const isDark = document.body.classList.contains('dark-theme');
        const tooltipBg = isDark ? '#18181b' : '#ffffff';
        const tooltipColor = isDark ? '#f4f4f5' : '#0f172a';
        const tooltipBorder = isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(0, 0, 0, 0.06)';

        if (expenseChartInstance) {
            // Update chart data and options
            expenseChartInstance.data.labels = labels;
            expenseChartInstance.data.datasets[0].data = data;
            expenseChartInstance.data.datasets[0].backgroundColor = backgroundColor;
            expenseChartInstance.options.plugins.tooltip.backgroundColor = tooltipBg;
            expenseChartInstance.options.plugins.tooltip.titleColor = tooltipColor;
            expenseChartInstance.options.plugins.tooltip.bodyColor = tooltipColor;
            expenseChartInstance.options.plugins.tooltip.borderColor = tooltipBorder;
            expenseChartInstance.data.datasets[0].borderColor = isDark ? '#18181b' : '#ffffff';
            expenseChartInstance.data.datasets[0].borderWidth = isDark ? 2 : 1;
            expenseChartInstance.update();
        } else {
            expenseChartInstance = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: labels,
                    datasets: [{
                        data: data,
                        backgroundColor: backgroundColor,
                        borderWidth: isDark ? 2 : 1,
                        borderColor: isDark ? '#18181b' : '#ffffff',
                        hoverOffset: 4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '75%',
                    plugins: {
                        legend: {
                            display: false
                        },
                        tooltip: {
                            backgroundColor: tooltipBg,
                            titleColor: tooltipColor,
                            bodyColor: tooltipColor,
                            borderColor: tooltipBorder,
                            borderWidth: 1,
                            padding: 10,
                            bodyFont: {
                                family: 'Plus Jakarta Sans',
                                size: 12
                            },
                            callbacks: {
                                label: function(context) {
                                    const value = context.parsed;
                                    const percent = Math.round((value / totalExpenses) * 100);
                                    return ` ${context.label}: ${formatCurrency(value).replace(/\.00$/, '')} (${percent}%)`;
                                }
                            }
                        }
                    }
                }
            });
        }
    };

    // 5. Render History List & Filtering
    const renderHistory = () => {
        const searchQuery = searchInput.value.toLowerCase().trim();
        const typeSelection = filterType.value;
        const categorySelection = filterCategory.value;

        // Advanced filter values
        const startDateVal = filterStartDate.value;
        const endDateVal = filterEndDate.value;
        const minAmtVal = parseFloat(filterMinAmount.value);
        const maxAmtVal = parseFloat(filterMaxAmount.value);

        // Filter transaction array
        const filteredTx = transactions.filter(tx => {
            const matchesSearch = tx.description.toLowerCase().includes(searchQuery);
            const matchesType = typeSelection === 'all' || tx.type === typeSelection;
            const matchesCategory = categorySelection === 'all' || tx.category.toLowerCase() === categorySelection;
            
            // Date Filter
            let matchesDate = true;
            if (startDateVal) {
                matchesDate = matchesDate && (tx.date >= startDateVal);
            }
            if (endDateVal) {
                matchesDate = matchesDate && (tx.date <= endDateVal);
            }

            // Amount Filter
            let matchesAmount = true;
            const txAmt = parseFloat(tx.amount);
            if (!isNaN(minAmtVal)) {
                matchesAmount = matchesAmount && (txAmt >= minAmtVal);
            }
            if (!isNaN(maxAmtVal)) {
                matchesAmount = matchesAmount && (txAmt <= maxAmtVal);
            }

            return matchesSearch && matchesType && matchesCategory && matchesDate && matchesAmount;
        });

        // Sort: based on user selection
        const sortSelection = sortBy.value;
        filteredTx.sort((a, b) => {
            if (sortSelection === 'date-desc') {
                return new Date(b.date) - new Date(a.date);
            } else if (sortSelection === 'date-asc') {
                return new Date(a.date) - new Date(b.date);
            } else if (sortSelection === 'amount-desc') {
                return parseFloat(b.amount) - parseFloat(a.amount);
            } else if (sortSelection === 'amount-asc') {
                return parseFloat(a.amount) - parseFloat(b.amount);
            } else if (sortSelection === 'desc-asc') {
                return a.description.localeCompare(b.description);
            } else if (sortSelection === 'desc-desc') {
                return b.description.localeCompare(a.description);
            }
            return 0;
        });

        // Display empty state or table
        if (filteredTx.length === 0) {
            tableContainer.classList.add('hide');
            tableEmptyState.style.display = 'block';
            return;
        }

        tableContainer.classList.remove('hide');
        tableEmptyState.style.display = 'none';

        // Populate table body
        tableBody.innerHTML = '';
        filteredTx.forEach(tx => {
            const row = document.createElement('tr');
            const color = getCategoryColor(tx.category);
            const isIncome = tx.type === 'income';

            // Format date for displays
            const d = new Date(tx.date);
            const formattedDate = d.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });

            const paymentMethod = tx.payment || 'UPI';
            // Map payment method to CSS class: "UPI / Bank Transfer" → "upi", "Card" → "card", "Cash" → "cash"
            const payClassMap = { 'UPI': 'upi', 'UPI / Bank Transfer': 'upi', 'Card': 'card', 'Cash': 'cash' };
            const payClass = payClassMap[paymentMethod] || paymentMethod.toLowerCase().split('/')[0].trim();

            row.innerHTML = `
                <td><strong>${tx.description}</strong></td>
                <td>
                    <span class="cat-badge" style="background-color: ${color}20; color: ${color}">
                        ${tx.category}
                    </span>
                </td>
                <td>
                    <span class="pay-badge ${payClass}">
                        ${paymentMethod}
                    </span>
                </td>
                <td>${formattedDate}</td>
                <td>
                    <span class="tx-amount ${tx.type}">
                        ${isIncome ? '+' : '-'}${formatCurrency(tx.amount)}
                    </span>
                </td>
                <td style="white-space: nowrap;">
                    <button class="btn-edit" data-id="${tx.id}" aria-label="Edit Transaction" style="background: transparent; border: none; color: var(--text-muted); cursor: pointer; padding: 6px; border-radius: 6px; display: inline-flex; transition: var(--transition); margin-right: 4px;">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                    </button>
                    <button class="btn-delete" data-id="${tx.id}" aria-label="Delete Transaction">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/><line x1="10" y1="11" x2="10" y2="17"/><line x1="14" y1="11" x2="14" y2="17"/></svg>
                    </button>
                </td>
            `;
            tableBody.appendChild(row);
        });

        // Add Delete listeners
        tableBody.querySelectorAll('.btn-delete').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const txId = e.currentTarget.getAttribute('data-id');
                deleteTransaction(txId);
            });
        });

        // Add Edit listeners
        tableBody.querySelectorAll('.btn-edit').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const txId = e.currentTarget.getAttribute('data-id');
                startEditTransaction(txId);
            });
        });
    };

    const deleteTransaction = (id) => {
        if (editingTxId === id) {
            cancelEditTransaction();
        }
        transactions = transactions.filter(tx => tx.id !== id);
        saveTransactions();
        updateDashboard();
        renderHistory();
        updateFilterCategories();
        showToast('Transaction deleted.', 'info');
    };

    const startEditTransaction = (id) => {
        const tx = transactions.find(t => t.id === id);
        if (!tx) return;

        editingTxId = id;
        setFormMode(tx.type);
        
        txDescription.value = tx.description;
        txAmount.value = tx.amount;
        txCategory.value = tx.category;
        txDate.value = tx.date || new Date().toISOString().split('T')[0];
        txPayment.value = tx.payment || 'UPI';

        document.getElementById('form-card-title').textContent = 'Edit Transaction';
        document.getElementById('btn-submit-tx-text').textContent = 'Update Transaction';
        
        const formIcon = document.getElementById('form-card-icon');
        formIcon.innerHTML = `
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
            <path d="M18.5 2.5a2.121 2.121 0 1 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
        `;
        
        btnCancelEdit.classList.remove('hide');
        document.getElementById('dashboard').scrollIntoView({ behavior: 'smooth' });
    };

    const cancelEditTransaction = () => {
        editingTxId = null;
        txDescription.value = '';
        txAmount.value = '';
        txCategory.selectedIndex = 0;
        setTodayDate();
        txPayment.value = 'UPI';
        resetFormErrors();

        document.getElementById('form-card-title').textContent = 'Add Transaction';
        document.getElementById('btn-submit-tx-text').textContent = 'Add Transaction';
        
        const formIcon = document.getElementById('form-card-icon');
        formIcon.innerHTML = `
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="16" />
            <line x1="8" y1="12" x2="16" y2="12" />
        `;
        
        btnCancelEdit.classList.add('hide');
    };

    const setTodayDate = () => {
        if (txDate) {
            txDate.value = new Date().toISOString().split('T')[0];
        }
    };

    // 6. Form Submit handler
    transactionForm.addEventListener('submit', (e) => {
        e.preventDefault();

        // Capture edit state before it gets nulled
        const wasEditing = !!editingTxId;

        // Custom validation check
        let isValid = true;

        if (txDescription.value.trim().length === 0) {
            txDescription.parentElement.classList.add('invalid');
            isValid = false;
        } else {
            txDescription.parentElement.classList.remove('invalid');
        }

        const amtValue = parseFloat(txAmount.value);
        if (isNaN(amtValue) || amtValue <= 0) {
            txAmount.parentElement.classList.add('invalid');
            isValid = false;
        } else {
            txAmount.parentElement.classList.remove('invalid');
        }

        if (!txCategory.value) {
            txCategory.parentElement.classList.add('invalid');
            isValid = false;
        } else {
            txCategory.parentElement.classList.remove('invalid');
        }

        if (!txDate.value) {
            txDate.parentElement.classList.add('invalid');
            isValid = false;
        } else {
            txDate.parentElement.classList.remove('invalid');
        }

        if (!isValid) return;

        if (editingTxId) {
            // Update existing transaction
            const index = transactions.findIndex(t => t.id === editingTxId);
            if (index !== -1) {
                transactions[index].description = txDescription.value.trim();
                transactions[index].amount = amtValue;
                transactions[index].category = txCategory.value;
                transactions[index].type = activeType;
                transactions[index].date = txDate.value;
                transactions[index].payment = txPayment.value;
            }
            editingTxId = null;
            btnCancelEdit.classList.add('hide');
            
            // Restore labels
            document.getElementById('form-card-title').textContent = 'Add Transaction';
            document.getElementById('btn-submit-tx-text').textContent = 'Add Transaction';
            
            const formIcon = document.getElementById('form-card-icon');
            formIcon.innerHTML = `
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="16" />
                <line x1="8" y1="12" x2="16" y2="12" />
            `;
        } else {
            // Create new transaction
            const newTx = {
                id: 'tx-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
                description: txDescription.value.trim(),
                amount: amtValue,
                type: activeType,
                category: txCategory.value,
                date: txDate.value,
                payment: txPayment.value
            };
            transactions.push(newTx);
        }

        saveTransactions();
        
        // Reset Inputs
        txDescription.value = '';
        txAmount.value = '';
        txCategory.selectedIndex = 0;
        setTodayDate();
        txPayment.value = 'UPI';
        resetFormErrors();

        // Refresh calculations and tables
        updateDashboard();
        renderHistory();
        updateFilterCategories();

        // Show success toast
        showToast(wasEditing ? 'Transaction updated successfully!' : 'Transaction added successfully!', 'success');

        // Trigger brief success checkmark animation on button
        const submitBtn = document.getElementById('btn-submit-tx');
        submitBtn.style.transform = 'scale(0.96)';
        setTimeout(() => {
            submitBtn.style.transform = '';
        }, 150);
    });

    // Setup input dynamic typing validators
    txDescription.addEventListener('input', () => {
        if (txDescription.value.trim().length > 0) {
            txDescription.parentElement.classList.remove('invalid');
        }
    });

    txAmount.addEventListener('input', () => {
        if (parseFloat(txAmount.value) > 0) {
            txAmount.parentElement.classList.remove('invalid');
        }
    });

    txCategory.addEventListener('change', () => {
        if (txCategory.value) {
            txCategory.parentElement.classList.remove('invalid');
        }
    });

    // Setup input dynamic typing validators
    txDate.addEventListener('input', () => {
        if (txDate.value) {
            txDate.parentElement.classList.remove('invalid');
        }
    });

    btnCancelEdit.addEventListener('click', cancelEditTransaction);

    // Tab button selectors
    tabIncome.addEventListener('click', () => setFormMode('income'));
    tabExpense.addEventListener('click', () => setFormMode('expense'));

    // 7. Modal Handlers & Settings Hub Tabs
    const openModal = () => {
        // Reset tabs in modal
        document.querySelectorAll('.settings-tab-btn').forEach(btn => btn.classList.remove('active'));
        document.querySelectorAll('.settings-tab-content').forEach(content => content.classList.add('hide'));
        
        // Default to Budget Tab
        document.querySelector('.settings-tab-btn[data-target="tab-settings-budget"]').classList.add('active');
        document.getElementById('tab-settings-budget').classList.remove('hide');

        budgetInput.value = budgetLimit;
        budgetInput.parentElement.classList.remove('invalid');

        // Reset Category Manager defaults
        settingsCatType = 'income';
        settingsCatIncomeBtn.classList.add('active');
        settingsCatExpenseBtn.classList.remove('active');
        newCategoryInput.value = '';
        newCatError.style.display = 'none';
        renderSettingsCategories();

        budgetModal.style.display = 'flex';
        body.classList.add('no-scroll');
    };

    const closeModal = () => {
        budgetModal.style.display = 'none';
        body.classList.remove('no-scroll');
    };

    btnEditBudget.addEventListener('click', openModal);
    document.getElementById('settings-link').addEventListener('click', (e) => {
        e.preventDefault();
        openModal();
    });

    btnCloseModal.addEventListener('click', closeModal);
    btnCancelBudget.addEventListener('click', closeModal);
    
    btnSaveBudget.addEventListener('click', () => {
        const val = parseFloat(budgetInput.value);
        if (isNaN(val) || val < 1) {
            budgetInput.parentElement.classList.add('invalid');
            return;
        }

        budgetLimit = val;
        saveBudget();
        updateDashboard();
        closeModal();
    });

    // Close modal when clicking outside of it
    window.addEventListener('click', (e) => {
        if (e.target === budgetModal) {
            closeModal();
        }
    });

    // Settings Modal tab switcher click binding
    document.querySelectorAll('.settings-tab-btn').forEach(tabBtn => {
        tabBtn.addEventListener('click', (e) => {
            document.querySelectorAll('.settings-tab-btn').forEach(btn => btn.classList.remove('active'));
            e.currentTarget.classList.add('active');
            
            document.querySelectorAll('.settings-tab-content').forEach(content => content.classList.add('hide'));
            const targetId = e.currentTarget.getAttribute('data-target');
            document.getElementById(targetId).classList.remove('hide');
        });
    });

    // Category Manager Controls
    const renderSettingsCategories = () => {
        settingsCategoryList.innerHTML = '';
        const cats = categories[settingsCatType] || [];
        
        if (cats.length === 0) {
            settingsCategoryList.innerHTML = '<p style="font-size: 0.85rem; color: var(--text-muted); text-align: center; padding: 12px;">No categories in this list</p>';
            return;
        }

        cats.forEach(cat => {
            const div = document.createElement('div');
            div.className = 'settings-category-item';
            div.style.display = 'flex';
            div.style.justifyContent = 'space-between';
            div.style.alignItems = 'center';
            div.style.padding = '8px 12px';
            div.style.borderRadius = '8px';
            div.style.backgroundColor = 'var(--bg-primary)';
            div.style.border = '1px solid var(--border-color)';
            div.style.marginBottom = '6px';
            
            div.innerHTML = `
                <span class="settings-category-name" style="font-size: 0.9rem; font-weight: 500;">${cat}</span>
                <button class="btn-remove-cat" data-cat="${cat}" aria-label="Delete Category" style="background: transparent; border: none; color: var(--text-muted); cursor: pointer; padding: 4px; border-radius: 4px; display: inline-flex; transition: var(--transition);">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            `;
            settingsCategoryList.appendChild(div);
        });
        
        // Attach remove events
        settingsCategoryList.querySelectorAll('.btn-remove-cat').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const catToRemove = e.currentTarget.getAttribute('data-cat');
                removeCategory(catToRemove);
            });
        });
    };

    const removeCategory = (catName) => {
        const count = transactions.filter(t => t.category.toLowerCase() === catName.toLowerCase()).length;
        if (count > 0) {
            alert(`Cannot delete "${catName}" because it is currently used by ${count} transaction(s). Please edit or delete those transactions first.`);
            return;
        }
        
        if (!confirm(`Are you sure you want to delete the category "${catName}"?`)) return;
        
        categories[settingsCatType] = categories[settingsCatType].filter(c => c.toLowerCase() !== catName.toLowerCase());
        localStorage.setItem('et_categories', JSON.stringify(categories));
        
        renderSettingsCategories();
        updateFormCategories();
        updateFilterCategories();
    };

    const addCategory = () => {
        const val = newCategoryInput.value.trim();
        if (!val) return;
        
        const exists = categories[settingsCatType].some(c => c.toLowerCase() === val.toLowerCase());
        if (exists) {
            newCatError.textContent = 'This category already exists.';
            newCatError.style.display = 'block';
            return;
        }
        
        newCatError.style.display = 'none';
        categories[settingsCatType].push(val);
        localStorage.setItem('et_categories', JSON.stringify(categories));
        
        newCategoryInput.value = '';
        renderSettingsCategories();
        updateFormCategories();
        updateFilterCategories();
    };

    settingsCatIncomeBtn.addEventListener('click', () => {
        settingsCatType = 'income';
        settingsCatIncomeBtn.classList.add('active');
        settingsCatExpenseBtn.classList.remove('active');
        newCatError.style.display = 'none';
        renderSettingsCategories();
    });

    settingsCatExpenseBtn.addEventListener('click', () => {
        settingsCatType = 'expense';
        settingsCatExpenseBtn.classList.add('active');
        settingsCatIncomeBtn.classList.remove('active');
        newCatError.style.display = 'none';
        renderSettingsCategories();
    });

    btnAddCategory.addEventListener('click', addCategory);
    newCategoryInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addCategory();
    });

    // Data Management Danger Zone
    btnResetDemo.addEventListener('click', () => {
        if (confirm('Are you sure you want to discard your current data and reset to demo data?')) {
            seedMockData();
            updateDashboard();
            renderHistory();
            updateFilterCategories();
            closeModal();
        }
    });

    btnClearAll.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear ALL transactions? This cannot be undone.')) {
            transactions = [];
            saveTransactions();
            updateDashboard();
            renderHistory();
            updateFilterCategories();
            closeModal();
        }
    });    // 8. Filters & Search inputs action
    searchInput.addEventListener('input', renderHistory);
    filterType.addEventListener('change', renderHistory);
    filterCategory.addEventListener('change', renderHistory);
    sortBy.addEventListener('change', renderHistory);

    // Advanced Filters input/change listeners
    filterStartDate.addEventListener('input', renderHistory);
    filterEndDate.addEventListener('input', renderHistory);
    filterMinAmount.addEventListener('input', renderHistory);
    filterMaxAmount.addEventListener('input', renderHistory);

    // Toggle advanced filters panel
    btnToggleFilters.addEventListener('click', () => {
        advancedFiltersPanel.classList.toggle('hide');
        btnToggleFilters.classList.toggle('active');
    });

    // Reset advanced filters
    btnResetFilters.addEventListener('click', () => {
        filterStartDate.value = '';
        filterEndDate.value = '';
        filterMinAmount.value = '';
        filterMaxAmount.value = '';
        renderHistory();
    });

    // 9. CSV Export function
    const exportToCSV = () => {
        if (transactions.length === 0) {
            alert('No transactions to export.');
            return;
        }

        // Get currently filtered list
        const searchQuery = searchInput.value.toLowerCase().trim();
        const typeSelection = filterType.value;
        const categorySelection = filterCategory.value;
        const startDateVal = filterStartDate.value;
        const endDateVal = filterEndDate.value;
        const minAmtVal = parseFloat(filterMinAmount.value);
        const maxAmtVal = parseFloat(filterMaxAmount.value);

        const filteredTx = transactions.filter(tx => {
            const matchesSearch = tx.description.toLowerCase().includes(searchQuery);
            const matchesType = typeSelection === 'all' || tx.type === typeSelection;
            const matchesCategory = categorySelection === 'all' || tx.category.toLowerCase() === categorySelection;
            
            let matchesDate = true;
            if (startDateVal) matchesDate = matchesDate && (tx.date >= startDateVal);
            if (endDateVal) matchesDate = matchesDate && (tx.date <= endDateVal);

            let matchesAmount = true;
            const txAmt = parseFloat(tx.amount);
            if (!isNaN(minAmtVal)) matchesAmount = matchesAmount && (txAmt >= minAmtVal);
            if (!isNaN(maxAmtVal)) matchesAmount = matchesAmount && (txAmt <= maxAmtVal);
            
            return matchesSearch && matchesType && matchesCategory && matchesDate && matchesAmount;
        });

        if (filteredTx.length === 0) {
            alert('No filtered transactions to export.');
            return;
        }

        // CSV Headers
        let csvContent = 'data:text/csv;charset=utf-8,';
        csvContent += 'Transaction,Type,Category,Payment Method,Amount (INR),Date\n';

        filteredTx.forEach(tx => {
            // Escape any double quotes in name
            const escapedDesc = tx.description.replace(/"/g, '""');
            const paymentMethod = tx.payment || 'UPI';
            const row = `"${escapedDesc}",${tx.type},${tx.category},"${paymentMethod}",${tx.amount},${tx.date}`;
            csvContent += row + '\n';
        });

        // Trigger Download
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `expense_tracker_export_${new Date().toISOString().split('T')[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    };

    // PDF Export function
    const exportToPDF = () => {
        if (transactions.length === 0) {
            alert('No transactions to export.');
            return;
        }

        // Get currently filtered list
        const searchQuery = searchInput.value.toLowerCase().trim();
        const typeSelection = filterType.value;
        const categorySelection = filterCategory.value;
        const startDateVal = filterStartDate.value;
        const endDateVal = filterEndDate.value;
        const minAmtVal = parseFloat(filterMinAmount.value);
        const maxAmtVal = parseFloat(filterMaxAmount.value);

        const filteredTx = transactions.filter(tx => {
            const matchesSearch = tx.description.toLowerCase().includes(searchQuery);
            const matchesType = typeSelection === 'all' || tx.type === typeSelection;
            const matchesCategory = categorySelection === 'all' || tx.category.toLowerCase() === categorySelection;
            
            let matchesDate = true;
            if (startDateVal) matchesDate = matchesDate && (tx.date >= startDateVal);
            if (endDateVal) matchesDate = matchesDate && (tx.date <= endDateVal);

            let matchesAmount = true;
            const txAmt = parseFloat(tx.amount);
            if (!isNaN(minAmtVal)) matchesAmount = matchesAmount && (txAmt >= minAmtVal);
            if (!isNaN(maxAmtVal)) matchesAmount = matchesAmount && (txAmt <= maxAmtVal);
            
            return matchesSearch && matchesType && matchesCategory && matchesDate && matchesAmount;
        });

        // Sort them before export
        const sortSelection = sortBy.value;
        filteredTx.sort((a, b) => {
            if (sortSelection === 'date-desc') return new Date(b.date) - new Date(a.date);
            if (sortSelection === 'date-asc') return new Date(a.date) - new Date(b.date);
            if (sortSelection === 'amount-desc') return parseFloat(b.amount) - parseFloat(a.amount);
            if (sortSelection === 'amount-asc') return parseFloat(a.amount) - parseFloat(b.amount);
            if (sortSelection === 'desc-asc') return a.description.localeCompare(b.description);
            if (sortSelection === 'desc-desc') return b.description.localeCompare(a.description);
            return 0;
        });

        if (filteredTx.length === 0) {
            alert('No filtered transactions to export.');
            return;
        }

        const { jsPDF } = window.jspdf;
        const doc = new jsPDF();

        // Title and Header Design
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(22);
        doc.setTextColor(15, 23, 42); // slate-900
        doc.text('Personal Expense Tracker', 14, 20);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(100, 116, 139); // slate-500
        doc.text(`Financial Summary Report — Generated on ${new Date().toLocaleDateString()}`, 14, 26);

        // Stats boxes calculation
        let incSum = 0;
        let expSum = 0;
        filteredTx.forEach(t => {
            const val = parseFloat(t.amount);
            if (t.type === 'income') incSum += val;
            else expSum += val;
        });
        const balSum = incSum - expSum;

        // Draw metrics rectangle block
        doc.setFillColor(248, 250, 252); // slate-50
        doc.roundedRect(14, 32, 182, 24, 4, 4, 'F');
        doc.setDrawColor(226, 232, 240); // slate-200
        doc.roundedRect(14, 32, 182, 24, 4, 4, 'S');

        // Draw stats texts in block
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text('TOTAL INCOME', 20, 39);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(16, 185, 129); // emerald-500
        doc.text(formatCurrency(incSum), 20, 46);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text('TOTAL EXPENSES', 80, 39);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        doc.setTextColor(239, 68, 68); // rose-500
        doc.text(formatCurrency(expSum), 80, 46);

        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9);
        doc.setTextColor(100, 116, 139);
        doc.text('NET BALANCE', 140, 39);
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(12);
        if (balSum >= 0) { doc.setTextColor(14, 165, 233); } else { doc.setTextColor(239, 68, 68); } // lightblue or red
        doc.text(formatCurrency(balSum), 140, 46);

        // Prep transaction list table data
        const headers = [['#', 'Transaction Details', 'Type', 'Category', 'Payment', 'Date', 'Amount']];
        const bodyRows = filteredTx.map((tx, idx) => {
            const dateObj = new Date(tx.date);
            const formattedDate = dateObj.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });
            const formattedAmt = `${tx.type === 'income' ? '+' : '-'}${formatCurrency(tx.amount)}`;
            return [
                idx + 1,
                tx.description,
                tx.type.toUpperCase(),
                tx.category,
                tx.payment || 'UPI',
                formattedDate,
                formattedAmt
            ];
        });

        // Render Table using autoTable plugin
        doc.autoTable({
            startY: 62,
            head: headers,
            body: bodyRows,
            theme: 'grid',
            headStyles: {
                fillColor: [15, 23, 42], // slate-900
                textColor: [255, 255, 255],
                fontStyle: 'bold',
                halign: 'left',
                fontSize: 9
            },
            columnStyles: {
                0: { cellWidth: 10, halign: 'center' },
                2: { cellWidth: 20 },
                4: { cellWidth: 25 },
                5: { cellWidth: 30 },
                6: { halign: 'right', fontStyle: 'bold' }
            },
            didParseCell: function (data) {
                if (data.section === 'body' && data.column.index === 6) {
                    const cellVal = data.cell.text[0];
                    if (cellVal.startsWith('+')) {
                        data.cell.styles.textColor = [16, 185, 129]; // Green for income
                    } else {
                        data.cell.styles.textColor = [239, 68, 68]; // Red for expenses
                    }
                }
                if (data.section === 'body' && data.column.index === 2) {
                    const typeText = data.cell.text[0];
                    if (typeText === 'INCOME') {
                        data.cell.styles.textColor = [16, 185, 129];
                    } else {
                        data.cell.styles.textColor = [239, 68, 68];
                    }
                }
            },
            styles: {
                font: 'helvetica',
                fontSize: 9,
                cellPadding: 4
            },
            alternateRowStyles: {
                fillColor: [250, 250, 250]
            }
        });

        // Save PDF
        doc.save(`expense_tracker_report_${new Date().toISOString().split('T')[0]}.pdf`);
    };

    btnExport.addEventListener('click', exportToCSV);
    btnExportPDF.addEventListener('click', exportToPDF);


    // ── 11. Excel Export ───────────────────────────────────────────────────────
    const exportToExcel = () => {
        if (transactions.length === 0) {
            showToast('No transactions to export.', 'warning');
            return;
        }

        // Respect current filters
        const searchQuery  = searchInput.value.toLowerCase().trim();
        const typeSelection = filterType.value;
        const catSelection  = filterCategory.value;
        const startDateVal  = filterStartDate.value;
        const endDateVal    = filterEndDate.value;
        const minAmt = parseFloat(filterMinAmount.value);
        const maxAmt = parseFloat(filterMaxAmount.value);

        const filtered = transactions.filter(tx => {
            if (!tx.description.toLowerCase().includes(searchQuery)) return false;
            if (typeSelection !== 'all' && tx.type !== typeSelection) return false;
            if (catSelection  !== 'all' && tx.category.toLowerCase() !== catSelection) return false;
            if (startDateVal && tx.date < startDateVal) return false;
            if (endDateVal   && tx.date > endDateVal)   return false;
            const amt = parseFloat(tx.amount);
            if (!isNaN(minAmt) && amt < minAmt) return false;
            if (!isNaN(maxAmt) && amt > maxAmt) return false;
            return true;
        });

        if (filtered.length === 0) {
            showToast('No filtered transactions to export.', 'warning');
            return;
        }

        // Summary rows at top
        let totalInc = 0, totalExp = 0;
        filtered.forEach(t => {
            const v = parseFloat(t.amount);
            if (t.type === 'income') totalInc += v; else totalExp += v;
        });

        const summaryRows = [
            ['Expense Tracker – Financial Export'],
            [`Generated: ${new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}`],
            [],
            ['Total Income', `₹${totalInc.toFixed(2)}`, 'Total Expenses', `₹${totalExp.toFixed(2)}`, 'Net Balance', `₹${(totalInc - totalExp).toFixed(2)}`],
            [],
            ['#', 'Description', 'Type', 'Category', 'Payment Method', 'Amount (₹)', 'Date']
        ];

        const dataRows = filtered.map((tx, i) => [
            i + 1,
            tx.description,
            tx.type.charAt(0).toUpperCase() + tx.type.slice(1),
            tx.category,
            tx.payment || 'UPI',
            parseFloat(tx.amount),
            tx.date
        ]);

        const wsData = [...summaryRows, ...dataRows];
        const ws = XLSX.utils.aoa_to_sheet(wsData);

        // Column widths
        ws['!cols'] = [{ wch: 4 }, { wch: 28 }, { wch: 10 }, { wch: 18 }, { wch: 16 }, { wch: 14 }, { wch: 14 }];

        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Transactions');
        XLSX.writeFile(wb, `expense_tracker_${new Date().toISOString().split('T')[0]}.xlsx`);
        showToast(`Exported ${filtered.length} transactions to Excel ✓`, 'success');
    };

    // ── 12. Excel / CSV Import ─────────────────────────────────────────────────
    const importFromExcel = (file) => {
        if (!file) return;
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const data = new Uint8Array(e.target.result);
                const workbook = XLSX.read(data, { type: 'array', cellDates: true });
                const sheetName = workbook.SheetNames[0];
                const ws = workbook.Sheets[sheetName];
                const rows = XLSX.utils.sheet_to_json(ws, { header: 1 });

                if (!rows || rows.length < 2) {
                    showToast('File is empty or has no data rows.', 'error');
                    return;
                }

                // Find the header row — look for a row containing "description" or "transaction"
                let headerRowIdx = -1;
                for (let i = 0; i < Math.min(rows.length, 12); i++) {
                    const row = rows[i].map(c => String(c || '').toLowerCase());
                    if (row.some(c => c.includes('description') || c.includes('transaction'))) {
                        headerRowIdx = i;
                        break;
                    }
                }

                if (headerRowIdx === -1) {
                    showToast('Could not detect headers. Ensure a row with "Description", "Type", "Amount", "Date" exists.', 'error');
                    return;
                }

                const headers = rows[headerRowIdx].map(h => String(h || '').toLowerCase().trim());
                const colIdx = (names) => {
                    for (const n of names) {
                        const i = headers.findIndex(h => h.includes(n));
                        if (i !== -1) return i;
                    }
                    return -1;
                };

                const iDesc    = colIdx(['description', 'transaction', 'name']);
                const iType    = colIdx(['type']);
                const iCat     = colIdx(['category']);
                const iAmt     = colIdx(['amount']);
                const iDate    = colIdx(['date']);
                const iPayment = colIdx(['payment', 'method']);

                if (iDesc === -1 || iAmt === -1) {
                    showToast('Missing required columns: "Description" and "Amount" are mandatory.', 'error');
                    return;
                }

                let added = 0, skipped = 0;
                const today = new Date().toISOString().split('T')[0];

                for (let r = headerRowIdx + 1; r < rows.length; r++) {
                    const row = rows[r];
                    if (!row || row.length === 0) continue;

                    const desc = String(row[iDesc] || '').trim();
                    const rawAmt = parseFloat(String(row[iAmt] || '').replace(/[^0-9.\-]/g, ''));

                    if (!desc || isNaN(rawAmt) || rawAmt <= 0) { skipped++; continue; }

                    // Determine type
                    let type = 'expense';
                    if (iType !== -1) {
                        const t = String(row[iType] || '').toLowerCase();
                        if (t.includes('income') || t.includes('credit') || t.includes('in')) type = 'income';
                    }

                    // Category
                    let cat = 'Other';
                    if (iCat !== -1 && row[iCat]) {
                        const importedCat = String(row[iCat]).trim();
                        // Auto-register category if unknown
                        const allCats = [...categories.income, ...categories.expense];
                        if (!allCats.some(c => c.toLowerCase() === importedCat.toLowerCase())) {
                            categories[type].push(importedCat);
                        }
                        cat = importedCat;
                    }

                    // Date — handle Excel serial numbers and string dates
                    let txDate = today;
                    if (iDate !== -1 && row[iDate]) {
                        const rawDate = row[iDate];
                        if (rawDate instanceof Date) {
                            txDate = rawDate.toISOString().split('T')[0];
                        } else if (typeof rawDate === 'number') {
                            const d = XLSX.SSF.parse_date_code(rawDate);
                            if (d) txDate = `${d.y}-${String(d.m).padStart(2,'0')}-${String(d.d).padStart(2,'0')}`;
                        } else {
                            const parsed = new Date(rawDate);
                            if (!isNaN(parsed)) txDate = parsed.toISOString().split('T')[0];
                        }
                    }

                    // Payment method
                    let payment = 'UPI';
                    if (iPayment !== -1 && row[iPayment]) payment = String(row[iPayment]).trim() || 'UPI';

                    transactions.push({
                        id: 'imp-' + Date.now() + '-' + Math.floor(Math.random() * 9999),
                        description: desc,
                        amount: Math.abs(rawAmt),
                        type,
                        category: cat,
                        date: txDate,
                        payment
                    });
                    added++;
                }

                if (added === 0) {
                    showToast(`No valid rows found. ${skipped} row(s) skipped.`, 'warning');
                    return;
                }

                // Persist updated categories
                localStorage.setItem('et_categories', JSON.stringify(categories));
                saveTransactions();
                updateDashboard();
                renderHistory();
                updateFilterCategories();

                showToast(`Imported ${added} transaction${added > 1 ? 's' : ''} successfully!${skipped ? ` (${skipped} skipped)` : ''}`, 'success');
            } catch (err) {
                console.error('Import error:', err);
                showToast('Failed to read file. Ensure it is a valid .xlsx or .csv file.', 'error');
            } finally {
                // Reset file input so same file can be re-imported if needed
                inputImportExcel.value = '';
            }
        };

        reader.readAsArrayBuffer(file);
    };

    btnExportExcel.addEventListener('click', exportToExcel);
    inputImportExcel.addEventListener('change', (e) => importFromExcel(e.target.files[0]));


    const applyTheme = (theme) => {
        const isDark = theme === 'dark';
        if (isDark) {
            body.classList.add('dark-theme');
        } else {
            body.classList.remove('dark-theme');
        }

        // Destroy and re-render chart so it picks up the new theme colors
        if (expenseChartInstance) {
            expenseChartInstance.destroy();
            expenseChartInstance = null;
            updateDashboard(); // re-renders chart with correct dark/light colors
        }
    };

    themeToggle.addEventListener('click', () => {
        if (body.classList.contains('dark-theme')) {
            applyTheme('light');
            localStorage.setItem('et_theme', 'light');
        } else {
            applyTheme('dark');
            localStorage.setItem('et_theme', 'dark');
        }
    });

    // Init Theme Setup
    const savedTheme = localStorage.getItem('et_theme');
    if (savedTheme) {
        applyTheme(savedTheme);
    } else {
        // Default based on browser preference
        const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        applyTheme(prefersDark ? 'dark' : 'light');
    }

    // 11. Run Initial Load
    loadState();
    setFormMode('income'); // sets up category selects
    setTodayDate();
    updateFilterCategories();
    updateDashboard();
    renderHistory();
});
