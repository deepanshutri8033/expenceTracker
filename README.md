# Expense Tracker — Personal Finance Dashboard

A premium, responsive, single-page personal finance web application built using HTML, CSS, and Vanilla JavaScript. The dashboard helps users track their daily transactions, monitor category breakdowns via custom visual charts, manage monthly budgets, and analyze savings rates and daily spending velocity.

All data is securely persisted inside the browser using **Local Storage**, meaning no server deployment or sign-up is required to get started.

---

## 🚀 Key Features & Facilities

### 1. Real-Time Financial Statistics
*   **Total Income Card**: Displays the sum of all logged income transactions.
*   **Total Expenses Card**: Displays the sum of all logged expense transactions.
*   **Total Balance Card**: Live calculation of net cash flow (`Income - Expenses`). The color dynamically adjusts: positive balances show in a sleek teal/blue, and negative balances turn rose/red to alert the user.

### 2. Transaction Management (Complete CRUD)
*   **Add Transaction Form**:
    *   **Description**: Name of the transaction (e.g., Salary, Rent, Coffee).
    *   **Amount**: Financial value in Indian Rupees (₹).
    *   **Category**: Contextual classification (e.g., Food, Travel, Rent, Freelance).
    *   **Custom Date**: Select past or future dates (defaults to today).
    *   **Payment Method**: Label payments as `UPI / Bank Transfer`, `Card`, or `Cash`.
*   **Form Validation**: Inputs feature active client-side validators that display micro-error hints under empty or invalid fields.
*   **Update / Edit Mode**: Click the Edit icon on any transaction in the history log to load its details back into the form. The UI transitions automatically to "Edit Mode" with a "Cancel Edit" option.
*   **Delete Utility**: Instantly remove any transaction with a single click.

### 3. Visual Charts & Breakdown
*   **Dynamic Chart.js Donut Chart**: A fully interactive Doughnut chart that displays the exact proportions of your expenditures across different categories. Hovering segments displays dynamic tooltips with exact amounts and percentages.
*   **Legend List**: Sorted list showing expenditure totals per category along with percentages, matching the segment color.
*   **Empty State Handler**: Shows clean illustrations when no data is logged, prompting the user to start tracking.

### 4. Interactive Insights Panel
*   **Savings Rate Progress**: Displays the percentage of income saved relative to total earnings, complete with a clean visual progress indicator. Turns red and shows "Overspent by ₹X" when expenses exceed income.
*   **Daily Spend Velocity**: Calculates your average daily expenditure for the current calendar month.

### 5. Smart Budget Tracking
*   **Budget Progress Bar**: Tracks expenses against a monthly budget limit.
*   **Contextual Warnings**:
    *   **Within Budget**: Green progress bar.
    *   **Approaching Limit (>= 75%)**: Amber warning bar and status badge.
    *   **Budget Exceeded**: Red bar and error status badge.

### 6. Settings Hub Modal
*   **Monthly Budget Config**: Easily modify your monthly spend ceiling.
*   **Category Manager**:
    *   Add custom categories to both Income and Expense types.
    *   Custom categories are automatically assigned unique, HSL-generated visual colors.
    *   Delete categories (includes a safety mechanism preventing deletion of categories currently assigned to active transactions).
*   **Data Hub (Danger Zone)**:
    *   **Reset to Demo Data**: Load pre-populated mock transactions to explore dashboard functionalities.
    *   **Clear All Data**: Clean sweep of all transactions to start fresh.

### 7. Search, Filtering, Sorting, and Export
*   **Live Text Search**: Filters the history log instantly by description.
*   **Type & Category Filters**: Narrow down history transactions by Income/Expense type or specific category tags.
*   **Advanced Filters Panel**: Collapsible drawer featuring Date Range filters (Start Date & End Date) and Amount Range filters (Min & Max bounds).
*   **Transaction Sorting**: Dropdown sorting options to order the list by Date (Newest/Oldest), Amount (High to Low/Low to High), and Description (A-Z/Z-A).
*   **CSV Exporter**: Downloads a `.csv` file containing your full ledger (`Transaction Name, Type, Category, Payment Method, Amount, Date`).
*   **PDF Report Exporter**: Generates and downloads a beautifully styled PDF statement showing top stats summary cards (Income, Expenses, Net Balance) followed by a formatted data table of current filtered entries.
*   **Excel Exporter**: Downloads a `.xlsx` file with a summary header block and full transaction table, respecting all active filters.
*   **Excel / CSV Importer**: Upload an `.xlsx`, `.xls`, or `.csv` file to bulk-import transactions. Auto-detects header rows, handles Excel serial date numbers, and registers any unknown categories automatically.

### 8. Premium UI/UX & Themes
*   **Theme Switcher**: Fluid toggle between Light Mode and a custom Zinc Dark Mode. It checks system preference on initial load and remembers the user's selected preference in `localStorage`.
*   **Glassmorphism & Micro-animations**: Modern card designs, smooth transition curves, button scale feedback on clicks, and hover highlights.
*   **Toast Notifications**: Non-blocking slide-in toasts confirm every action — add, update, delete, export, and import — with success, info, warning, and error variants.
*   **Active Nav Highlighting**: The navbar "Dashboard" / "Reports" link updates automatically as you scroll using `IntersectionObserver`.
*   **Fully Responsive**: Adapts seamlessly to Desktops, Tablets, and Smartphones.

---

## 🛠️ Technology Stack

### Core — Zero Dependencies
| Layer | Technology | Detail |
|---|---|---|
| Structure | **HTML5** | Semantic tags — `<nav>`, `<main>`, `<footer>`; ARIA labels on interactive controls; `novalidate` + JS-driven custom validation |
| Styling | **CSS3** | 35 CSS custom properties (variables) for full theming; Flexbox (40 instances) + CSS Grid (3 instances); 3 `@keyframes` animations; 2 responsive breakpoints (992 px, 768 px); `color-scheme: dark` for native widget theming |
| Logic | **Vanilla ES6+ JavaScript** | 30 named functions; 41 event listeners; 12 feature modules; zero build tools or frameworks |

### External Libraries (CDN)
| Library | Version | CDN | Purpose |
|---|---|---|---|
| **Chart.js** | latest | `cdn.jsdelivr.net/npm/chart.js` | Interactive Doughnut chart with custom tooltips, dark/light theme switching, and animated segment rendering |
| **jsPDF** | 2.5.1 | `cdnjs.cloudflare.com` | Client-side PDF generation — draws text, colored rectangles, and styled summary blocks |
| **jsPDF-AutoTable** | 3.5.29 | `cdnjs.cloudflare.com` | Table layout plugin for jsPDF; renders the transaction history table with alternating row colors and per-column color coding |
| **SheetJS (xlsx)** | 0.20.2 | `cdn.sheetjs.com` | Excel `.xlsx` read/write; handles Excel serial date numbers, multi-sheet workbooks, and column width configuration |

### Typography
| Font | Weights Loaded | Source |
|---|---|---|
| **Plus Jakarta Sans** | 300, 400, 500, 600, 700 | Google Fonts (`font-display: swap`) |

### Browser APIs Used (no libraries)
| API | Used For |
|---|---|
| `localStorage` | Persisting transactions, budget limit, custom categories, and theme preference across sessions (4 keys: `et_transactions`, `et_budget_limit`, `et_categories`, `et_theme`) |
| `Intl.NumberFormat` | Locale-aware Indian Rupee formatting (`en-IN`, `INR`) throughout the UI |
| `FileReader` | Reading user-uploaded `.xlsx` / `.csv` files as `ArrayBuffer` for SheetJS parsing |
| `IntersectionObserver` | Updating the active navbar link as the user scrolls between Dashboard and Reports sections |
| `window.matchMedia` | Detecting system-level `prefers-color-scheme: dark` on first load |
| `Date` API | Seed data generation, burn rate calculation, Excel serial-to-date conversion, export filenames |
| `encodeURI` | Encoding CSV content into a data URI for the browser download trigger |

### Project Stats
| Metric | Count |
|---|---|
| Total lines of code | 3,776 |
| HTML | 619 lines |
| CSS | 1,558 lines |
| JavaScript | 1,599 lines |
| CSS custom properties | 35 |
| CSS selectors | 235 |
| JS named functions | 30 |
| JS event listeners | 41 |
| localStorage keys | 4 |

---

## 💻 Getting Started
1.  Download the project files (`index.html`, `styles.css`, `script.js`).
2.  Open `index.html` directly in any modern web browser (Chrome, Firefox, Safari, Edge).
3.  *Optional*: Use a local server extension (like VS Code Live Server) to host it locally.

> **Note:** All data is stored in your browser's Local Storage. Clearing browser data or using a different browser/device will start fresh.
