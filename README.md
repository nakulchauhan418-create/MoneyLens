# MoneyLens — AI-Powered Expense Tracker

A full-stack personal finance and expense management web app built with **React**, **Node.js / Express**, and the **Google Gemini API (`@google/genai`)**. MoneyLens features natural-language transaction entry, AI-generated monthly spending insights, interactive cash flow analytics, single-currency integrity locks, and a clean corporate **Blue & White** interface with Dark Mode.

---

## Key Features

- **Gemini AI Natural-Language Entry** — Type plain-English sentences (e.g., *"Spent ₹450 on groceries at DMart yesterday and ₹120 on coffee today"*) and automatically extract structured transactions (type, title, amount, category, date, description, confidence score) with editable review cards before batch-saving.
- **AI Monthly Spending Insights & Recommendations** — Powered by `@google/genai` Interactions API with strict JSON Schema output, exact server-side aggregation, a **0–100 Financial Health Score**, color-coded spending highlights, prioritized savings recommendations with estimated monthly savings, budget strategy, and next-month tips.
- **Smart Preview Fallback** — If `GEMINI_API_KEY` is not configured, the backend clearly indicates **Preview Mode** and falls back to a local rule-based parser/analyzer so reviewers can test the full workflow immediately without an API key.
- **Multi-Currency with Conversion Lock Protection** — Supports `USD ($)`, `INR (₹)`, `EUR (€)`, and `GBP (£)` with FontAwesome currency icons. Once transactions exist in an account's currency, attempting to switch to another currency triggers a warning popup to prevent distorted totals.
- **Executive Dashboard & Analytics** — 4-card KPI strip (Income, Expenses, Net Balance + Savings Rate, Monthly Budget progress meter), Chart.js cash flow trend chart, recent activity feed, min/max ranges, and Spending by Category breakdown.
- **Comprehensive Expense Categories** — Includes Rent/Housing, Fuel & Transport, Utilities & Bills, Vehicle & Maintenance, Education, Groceries, Health & Medical, Subscriptions, Takeaways & Dining, Clothing & Shopping, Travelling & Transit, and Other.
- **Search, Filter, Sort & CSV Export** — Filter all transactions by type, category, keyword, or date/amount sort order, and export statements as CSV.
- **Dynamic Per-User Profiles & Data Isolation** — Custom photo upload (Base64) or preset avatar badges, display name, tagline, dynamic login avatar preview, and isolated per-account storage.
- **Corporate Blue & White UI + Navy Dark Mode** — Built with `Inter` typography, `tabular-nums` alignment, hairline borders, and persisted light/dark theme switching.
- **Toast Notifications** — Real-time feedback for transactions, currency changes, budget updates, profile edits, and theme switches.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Frontend** | React 18, Styled Components, Chart.js (`react-chartjs-2`), Axios, `react-datepicker`, Moment.js, FontAwesome 6 |
| **Backend** | Node.js, Express 4, CORS, dotenv, Local JSON storage (`data.json`) |
| **AI Integration** | Google Gemini API via official `@google/genai` SDK (Interactions API with `response_format` JSON Schema) |

---

## Project Structure

```text
MoneyLens/
├── backend/
│   ├── aiService.js         # Gemini SDK integration, schema validation & local fallback
│   ├── server.js            # Express REST API (CRUD + AI endpoints)
│   ├── package.json         # Backend dependencies
│   ├── .env.example         # Environment variable template
│   ├── data.example.json    # Optional sample data schema
│   └── .gitignore
├── frontend/
│   ├── public/
│   │   ├── index.html       # Inter font, FontAwesome & MoneyLens metadata
│   │   └── manifest.json
│   ├── src/
│   │   ├── Components/
│   │   │   ├── AIInsights/          # Monthly AI health score & recommendations page
│   │   │   ├── AIQuickAdd/          # Natural-language transaction extraction widget
│   │   │   ├── Auth/                # Sign In / Register with dynamic avatar preview
│   │   │   ├── Button/              # Reusable button component
│   │   │   ├── Chart/               # Chart.js cash flow trend chart
│   │   │   ├── CurrencyLockModal/   # Single-currency protection popup
│   │   │   ├── Dashboard/           # Executive overview & budget tracking
│   │   │   ├── Expenses/            # Expense list & manual form
│   │   │   ├── Form/                # Income manual form
│   │   │   ├── IncomeItem/          # Transaction card component
│   │   │   ├── Incomes/             # Income list & entry view
│   │   │   ├── Navigation/          # Sidebar, currency/theme controls & profile
│   │   │   ├── ProfileModal/        # Dynamic avatar & profile customization modal
│   │   │   ├── Toast/               # Floating notification component
│   │   │   └── Transactions/        # Search, filter, sort & CSV export view
│   │   ├── History/                 # Recent activity widget
│   │   ├── context/globalContext.js # Shared state, API calls, theme & AI helpers
│   │   ├── styles/                  # Design tokens (Light/Dark) & layout
│   │   └── utils/                   # Icons, menu config, date formatting
│   └── package.json
├── .gitignore
└── README.md
```

---

## Getting Started

### Prerequisites
- **Node.js** 18+ (Node 20/22/24 recommended)
- *(Optional)* Free **Gemini API key** from [Google AI Studio](https://aistudio.google.com/apikey)

### 1. Start the Backend Server

```bash
cd backend
npm install
```

Copy `.env.example` to `.env` and add your Gemini API key (optional — works in Preview Mode without it):

```env
PORT=5000
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
```

*(Optionally copy `data.example.json` to `data.json` for sample data; otherwise `server.js` automatically creates an empty `data.json` on first run.)*

Start the backend:

```bash
node server.js
```

> Server runs at **http://localhost:5000**

### 2. Start the Frontend App

In a second terminal:

```bash
cd frontend
npm install
npm start
```

> App opens at **http://localhost:3000** (On Windows PowerShell, use `npm.cmd start` if script execution is restricted.)

### 3. Sign In
- Click **Continue with Demo Account (Prince)** for an instant walkthrough, or switch to **Register** to create a fresh isolated account.

---

## REST API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/get-incomes?userId=...` | Retrieve incomes for a user |
| `POST` | `/api/v1/add-income` | Create a new income record |
| `DELETE` | `/api/v1/delete-income/:id` | Delete an income record |
| `GET` | `/api/v1/get-expenses?userId=...` | Retrieve expenses for a user |
| `POST` | `/api/v1/add-expense` | Create a new expense record |
| `DELETE` | `/api/v1/delete-expense/:id` | Delete an expense record |
| `GET` | `/api/v1/ai/status` | Check Gemini API configuration & model |
| `POST` | `/api/v1/ai/parse-transaction` | Extract structured transaction(s) from natural language |
| `POST` | `/api/v1/ai/insights` | Generate monthly AI spending insights & recommendations |

---

## Security & Privacy Notes

- **Never commit `backend/.env` or `backend/data.json`** — both are excluded by `.gitignore`.
- The Gemini API key is stored strictly on the backend server and never exposed to the React client.
- Authentication in this demo uses browser `localStorage` for accounts/profiles; for production deployment, replace with hashed credentials (bcrypt), JWT/session auth, and a managed database (e.g., MongoDB or PostgreSQL).
- `aiService.js` includes automatic fallback across `gemini-3.5-flash-lite` → `gemini-4-hydrogen` → `gemini-3.8-flash` on transient `404`/`429`/`500`/`503`/`504` errors.
