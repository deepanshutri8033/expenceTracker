document.addEventListener('DOMContentLoaded', () => {
    // 1. App State
    let transactions = [];
    let budgetLimit = 50000;
    let activeType = 'income'; // default mode for form

    // Category mappings
    const categories = {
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

    // DOM Elements
    const body = document.body;
    const themeToggle = document.getElementById('theme-toggle');
    const tabIncome = document.getElementById('tab-income');
    const tabExpense = document.getElementById('tab-expense');
    const transactionForm = document.getElementById('transaction-form');
    const txDescription = document.getElementById('tx-description');
    const txAmount = document.getElementById('tx-amount');
    const txCategory = document.getElementById('tx-category');
    
    // Stats Displays
    const totalIncomeEl = document.getElementById('total-income');
    const totalExpensesEl = document.getElementById('total-expenses');
    const totalBalanceEl = document.getElementById('total-balance');

    // Chart & Breakdown Elements
    const chartEmpty = document.getElementById('chart-empty');
    const chartWrapper = document.getElementById('chart-wrapper');
    const donutSvg = document.getElementById('donut-svg');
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

    // History Table & Filters
    const searchInput = document.getElementById('search-input');
    const filterType = document.getElementById('filter-type');
    const filterCategory = document.getElementById('filter-category');
    const btnExport = document.getElementById('btn-export');
    const tableBody = document.getElementById('table-body');
    const tableContainer = document.getElementById('table-container');
    const tableEmptyState = document.getElementById('table-empty-state');

    // 2. Load Data from Local Storage & Initial Setup
    const loadState = () => {
        const storedTx = localStorage.getItem('et_transactions');
        const storedBudget = localStorage.getItem('et_budget_limit');
        
        if (storedBudget) {
            budgetLimit = parseFloat(storedBudget);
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

        // Render Donut Chart
        renderDonutChart(totalExpenses, expensesByCategory);
    };

    // Render Custom SVG Donut Chart
    const renderDonutChart = (totalExpenses, expensesByCategory) => {
        if (totalExpenses === 0) {
            chartEmpty.classList.remove('hide');
            chartWrapper.classList.add('hide');
            breakdownList.innerHTML = '';
            return;
        }

        chartEmpty.classList.add('hide');
        chartWrapper.classList.remove('hide');

        // Draw segments in SVG donut
        chartTotalLabel.textContent = formatCurrency(totalExpenses).replace(/\.00$/, '');

        // Remove old segments (keep ring and hole)
        const segments = donutSvg.querySelectorAll('.donut-segment');
        segments.forEach(seg => seg.remove());

        // Sort categories by expenditure (highest first)
        const sortedCategories = Object.entries(expensesByCategory).sort((a, b) => b[1] - a[1]);

        let cumulativePercentage = 0;
        breakdownList.innerHTML = '';

        sortedCategories.forEach(([category, amount]) => {
            const percentage = (amount / totalExpenses) * 100;
            const color = categoryColors[category] || '#94a3b8';

            // 1. Inject SVG Segment
            // Circumference of 15.915 radius is exactly 100
            const segment = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
            segment.setAttribute('class', 'donut-segment');
            segment.setAttribute('cx', '21');
            segment.setAttribute('cy', '21');
            segment.setAttribute('r', '15.915');
            segment.setAttribute('fill', 'transparent');
            segment.setAttribute('stroke', color);
            segment.setAttribute('stroke-width', '3.5');
            segment.setAttribute('stroke-dasharray', `${percentage} ${100 - percentage}`);
            segment.setAttribute('stroke-dashoffset', `-${cumulativePercentage}`);
            donutSvg.appendChild(segment);

            // 2. Add Legend Card in List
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

            cumulativePercentage += percentage;
        });
    };

    // 5. Render History List & Filtering
    const renderHistory = () => {
        const searchQuery = searchInput.value.toLowerCase().trim();
        const typeSelection = filterType.value;
        const categorySelection = filterCategory.value;

        // Filter transaction array
        const filteredTx = transactions.filter(tx => {
            const matchesSearch = tx.description.toLowerCase().includes(searchQuery);
            const matchesType = typeSelection === 'all' || tx.type === typeSelection;
            const matchesCategory = categorySelection === 'all' || tx.category.toLowerCase() === categorySelection;
            
            return matchesSearch && matchesType && matchesCategory;
        });

        // Sort: newest first
        filteredTx.sort((a, b) => new Date(b.date) - new Date(a.date));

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
            const color = categoryColors[tx.category] || '#94a3b8';
            const isIncome = tx.type === 'income';

            // Format date for displays
            const d = new Date(tx.date);
            const formattedDate = d.toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
            });

            row.innerHTML = `
                <td><strong>${tx.description}</strong></td>
                <td>
                    <span class="cat-badge" style="background-color: ${color}20; color: ${color}">
                        ${tx.category}
                    </span>
                </td>
                <td>${formattedDate}</td>
                <td>
                    <span class="tx-amount ${tx.type}">
                        ${isIncome ? '+' : '-'}${formatCurrency(tx.amount)}
                    </span>
                </td>
                <td>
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
    };

    const deleteTransaction = (id) => {
        transactions = transactions.filter(tx => tx.id !== id);
        saveTransactions();
        updateDashboard();
        renderHistory();
        updateFilterCategories();
    };

    // 6. Form Submit handler
    transactionForm.addEventListener('submit', (e) => {
        e.preventDefault();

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

        if (!isValid) return;

        // Create transaction
        const newTx = {
            id: 'tx-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
            description: txDescription.value.trim(),
            amount: amtValue,
            type: activeType,
            category: txCategory.value,
            date: new Date().toISOString().split('T')[0] // local ISO date format
        };

        transactions.push(newTx);
        saveTransactions();
        
        // Reset Inputs
        txDescription.value = '';
        txAmount.value = '';
        txCategory.selectedIndex = 0;
        resetFormErrors();

        // Refresh calculations and tables
        updateDashboard();
        renderHistory();
        updateFilterCategories();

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

    // Tab button selectors
    tabIncome.addEventListener('click', () => setFormMode('income'));
    tabExpense.addEventListener('click', () => setFormMode('expense'));

    // 7. Modal Handlers
    const openModal = () => {
        budgetInput.value = budgetLimit;
        budgetInput.parentElement.classList.remove('invalid');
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

    // 8. Filters & Search inputs action
    searchInput.addEventListener('input', renderHistory);
    filterType.addEventListener('change', renderHistory);
    filterCategory.addEventListener('change', renderHistory);

    // 9. CSV Export function
    const exportToCSV = () => {
        if (transactions.length === 0) {
            alert('No transactions to export.');
            return;
        }

        // CSV Headers
        let csvContent = 'data:text/csv;charset=utf-8,';
        csvContent += 'Transaction,Type,Category,Amount (INR),Date\n';

        transactions.forEach(tx => {
            // Escape any double quotes in name
            const escapedDesc = tx.description.replace(/"/g, '""');
            const row = `"${escapedDesc}",${tx.type},${tx.category},${tx.amount},${tx.date}`;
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

    btnExport.addEventListener('click', exportToCSV);

    // 10. Theme Toggle
    const applyTheme = (theme) => {
        if (theme === 'dark') {
            body.classList.add('dark-theme');
        } else {
            body.classList.remove('dark-theme');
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
    updateFilterCategories();
    updateDashboard();
    renderHistory();
});
