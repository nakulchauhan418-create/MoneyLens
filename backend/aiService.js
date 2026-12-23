const { GoogleGenAI } = require('@google/genai');

const EXPENSE_CATEGORIES = [
    'rent',
    'fuel',
    'utilities',
    'maintenance',
    'education',
    'groceries',
    'health',
    'subscriptions',
    'takeaways',
    'clothing',
    'travelling',
    'other'
];

const INCOME_CATEGORIES = [
    'salary',
    'freelancing',
    'investment',
    'stocks',
    'bitcoin',
    'bank',
    'youtube',
    'other'
];

const getApiKey = () => {
    const key = (process.env.GEMINI_API_KEY || '').trim();
    if (!key || key === 'your_gemini_api_key_here') return '';
    return key;
};

const getModel = () => (process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();

const getFallbackModels = (primary) => {
    const candidates = [primary, 'gemini-3.5-flash-lite', 'gemini-4-hydrogen', 'gemini-3.8-flash'];
    return [...new Set(candidates.filter(Boolean))];
};

const isGeminiConfigured = () => Boolean(getApiKey());

let cachedClient = null;
let cachedKey = '';

const getGeminiClient = () => {
    const apiKey = getApiKey();
    if (!apiKey) return null;
    if (!cachedClient || cachedKey !== apiKey) {
        cachedClient = new GoogleGenAI({ apiKey });
        cachedKey = apiKey;
    }
    return cachedClient;
};

const extractSdkErrorMessage = (err) => {
    if (err?.body) {
        try {
            const parsed = typeof err.body === 'string' ? JSON.parse(err.body) : err.body;
            const item = Array.isArray(parsed) ? parsed[0] : parsed;
            if (item?.error?.message) return item.error.message;
        } catch {
            // Fall through to err.message
        }
    }
    return err?.message || 'Gemini API request failed.';
};

const stripCodeFences = (text) => {
    if (!text) return '';
    return text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
};

const isValidISODate = (str) => /^\d{4}-\d{2}-\d{2}$/.test(str) && !isNaN(new Date(`${str}T00:00:00Z`).getTime());

const formatISODate = (dateObj) => {
    const d = dateObj instanceof Date && !isNaN(dateObj.getTime()) ? dateObj : new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
};

const shiftMonth = (monthStr, delta) => {
    const [y, m] = monthStr.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

const getItemMonth = (item) => {
    const raw = item.date || item.createdAt;
    if (!raw) return '';
    const d = new Date(raw);
    if (isNaN(d.getTime())) return '';
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

async function callGeminiJSON({ systemPrompt, userPrompt, responseSchema }) {
    const ai = getGeminiClient();
    if (!ai) {
        const err = new Error('GEMINI_API_KEY is not configured.');
        err.status = 503;
        throw err;
    }

    const modelsToTry = getFallbackModels(getModel());
    let lastError = null;

    for (const model of modelsToTry) {
        try {
            const interaction = await ai.interactions.create({
                model,
                ...(systemPrompt ? { system_instruction: systemPrompt } : {}),
                input: userPrompt,
                ...(responseSchema
                    ? {
                        response_format: {
                            type: 'text',
                            mime_type: 'application/json',
                            schema: responseSchema
                        }
                    }
                    : {})
            });

            const outputText = interaction?.output_text || '';
            if (!outputText.trim()) {
                throw new Error(`Gemini model ${model} returned an empty response.`);
            }

            const cleaned = stripCodeFences(outputText);
            return { parsed: JSON.parse(cleaned), model };
        } catch (err) {
            const status = err?.status && err.status >= 400 && err.status < 600 ? err.status : 500;
            const wrapped = new Error(extractSdkErrorMessage(err));
            wrapped.status = status;
            lastError = wrapped;

            // Fall back to the next live model only on transient demand/quota/unavailable errors
            if (![404, 429, 500, 503, 504].includes(status)) {
                throw wrapped;
            }
            console.warn(`Gemini model ${model} returned HTTP ${status}; trying fallback if available.`);
        }
    }

    throw lastError || new Error('All Gemini models failed.');
}

const sanitizeTransaction = (raw, todayISO, defaultType = 'expense') => {
    const type = raw.type === 'income' ? 'income' : (raw.type === 'expense' ? 'expense' : defaultType);
    const allowedCats = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    const rawCat = String(raw.category || 'other').toLowerCase().trim();
    const category = allowedCats.includes(rawCat) ? rawCat : 'other';

    const amount = Number(parseFloat(raw.amount).toFixed(2));
    const title = String(raw.title || '').trim().slice(0, 80) || (type === 'income' ? 'Income' : 'Expense');
    const description = String(raw.description || title).trim().slice(0, 240);
    const date = isValidISODate(String(raw.date || '').trim()) ? String(raw.date).trim() : todayISO;
    const confidence = Number.isFinite(Number(raw.confidence))
        ? Math.max(0, Math.min(1, Number(raw.confidence)))
        : 0.85;

    return {
        type,
        title,
        amount: isNaN(amount) || amount <= 0 ? 0 : amount,
        category,
        date,
        description,
        confidence
    };
};

// Rule-based preview fallback used ONLY when GEMINI_API_KEY is not configured
function localFallbackParse(text, todayISO, defaultType = 'expense') {
    const todayDate = isValidISODate(todayISO) ? new Date(`${todayISO}T12:00:00`) : new Date();
    const yesterdayDate = new Date(todayDate);
    yesterdayDate.setDate(todayDate.getDate() - 1);
    const yesterdayISO = formatISODate(yesterdayDate);

    const clauses = text
        .split(/(?:\s+(?:and|also|plus|then)\s+|[,;\n]+)/i)
        .map(s => s.trim())
        .filter(Boolean);

    const expenseKeywordMap = [
        { cat: 'rent', words: ['rent', 'housing', 'lease', 'hostel', 'pg ', 'room rent', 'flat'] },
        { cat: 'fuel', words: ['petrol', 'diesel', 'fuel', 'gas', 'cng', 'charging', 'ev '] },
        { cat: 'utilities', words: ['electric', 'electricity', 'water bill', 'wifi', 'broadband', 'internet', 'mobile bill', 'recharge', 'utility', 'gas bill'] },
        { cat: 'maintenance', words: ['car wash', 'wash', 'repair', 'service', 'maintenance', 'mechanic', 'tyre', 'oil change', 'plumber', 'electrician'] },
        { cat: 'groceries', words: ['grocer', 'dmart', 'supermarket', 'mart', 'vegetable', 'veggie', 'fruit', 'milk', 'grocery', 'bigbasket', 'blinkit', 'zepto', 'instamart'] },
        { cat: 'takeaways', words: ['coffee', 'cafe', 'tea', 'lunch', 'dinner', 'breakfast', 'pizza', 'burger', 'swiggy', 'zomato', 'food', 'meal', 'restaurant', 'snack', 'takeaway', 'starbucks', 'uber eats', 'doordash'] },
        { cat: 'subscriptions', words: ['netflix', 'spotify', 'prime', 'hotstar', 'subscription', 'membership', 'youtube premium', 'chatgpt', 'icloud', 'plan', 'monthly'] },
        { cat: 'travelling', words: ['uber', 'ola', 'rapido', 'cab', 'taxi', 'bus', 'train', 'flight', 'metro', 'travel', 'ticket', 'toll', 'parking'] },
        { cat: 'health', words: ['doctor', 'hospital', 'medicine', 'pharmacy', 'medical', 'clinic', 'gym', 'health', 'checkup', 'dentist'] },
        { cat: 'education', words: ['book', 'course', 'tuition', 'college', 'school', 'fee', 'exam', 'udemy', 'coursera', 'stationery', 'class'] },
        { cat: 'clothing', words: ['shirt', 'jeans', 'shoe', 'sneaker', 'clothes', 'clothing', 'dress', 'jacket', 'apparel', 'myntra', 'zara', 'h&m', 'shopping'] }
    ];

    const incomeKeywordMap = [
        { cat: 'salary', words: ['salary', 'paycheck', 'stipend', 'wage', 'payroll'] },
        { cat: 'freelancing', words: ['freelance', 'client', 'project', 'gig', 'consulting', 'contract'] },
        { cat: 'investment', words: ['dividend', 'mutual fund', 'interest', 'investment', 'return', 'fd'] },
        { cat: 'stocks', words: ['stock', 'share', 'equity', 'trading', 'profit'] },
        { cat: 'bitcoin', words: ['bitcoin', 'crypto', 'btc', 'eth', 'solana'] },
        { cat: 'youtube', words: ['youtube', 'adsense', 'sponsor', 'monetization'] },
        { cat: 'bank', words: ['bank', 'transfer', 'refund', 'cashback', 'deposit'] }
    ];

    const incomeTrigger = /\b(received|got|earned|salary|paycheck|stipend|refund|cashback|dividend|freelance\s+payment|bonus|credited|income|deposit)\b/i;
    const expenseTrigger = /\b(spent|paid|bought|purchased|ordered|bill|rent|fee|debited|expense|cost)\b/i;

    const extracted = [];

    for (const clause of clauses) {
        const amtMatch = clause.match(/(?:[$₹€£]|rs\.?|inr|usd|eur|gbp)?\s*(\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?|\d+(?:\.\d{1,2})?)\s*(k)?\b/i);
        if (!amtMatch) continue;

        let num = parseFloat(amtMatch[1].replace(/,/g, ''));
        if (amtMatch[2] && amtMatch[2].toLowerCase() === 'k') num *= 1000;
        if (!num || num <= 0) continue;

        let type = defaultType;
        if (incomeTrigger.test(clause) && !expenseTrigger.test(clause)) {
            type = 'income';
        } else if (expenseTrigger.test(clause) && !incomeTrigger.test(clause)) {
            type = 'expense';
        }

        let category = 'other';
        const lower = clause.toLowerCase();
        const map = type === 'income' ? incomeKeywordMap : expenseKeywordMap;
        for (const entry of map) {
            if (entry.words.some(w => lower.includes(w))) {
                category = entry.cat;
                break;
            }
        }

        let date = todayISO;
        if (/\byesterday\b/i.test(clause)) {
            date = yesterdayISO;
        } else {
            const isoMatch = clause.match(/\b(\d{4}-\d{2}-\d{2})\b/);
            if (isoMatch && isValidISODate(isoMatch[1])) date = isoMatch[1];
        }

        let cleanTitle = clause
            .replace(/(?:[$₹€£]|rs\.?|inr|usd|eur|gbp)?\s*\d{1,3}(?:,\d{3})*(?:\.\d{1,2})?k?\b/gi, '')
            .replace(/\b(spent|paid|bought|purchased|ordered|received|got|earned|today|yesterday|for|on|at|from|of|a|an|the|my|rs\.?|inr|usd|dollars?|rupees?)\b/gi, ' ')
            .replace(/\s+/g, ' ')
            .trim();

        if (cleanTitle.length > 0) {
            cleanTitle = cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1);
        } else {
            cleanTitle = category.charAt(0).toUpperCase() + category.slice(1);
        }

        extracted.push(sanitizeTransaction({
            type,
            title: cleanTitle.slice(0, 60),
            amount: num,
            category,
            date,
            description: clause,
            confidence: 0.72
        }, todayISO, defaultType));
    }

    return extracted.filter(t => t.amount > 0);
}

async function parseTransactionsWithAI({ text, currency = '$', todayISO, defaultType = 'expense' }) {
    const safeToday = isValidISODate(todayISO) ? todayISO : formatISODate(new Date());

    if (!isGeminiConfigured()) {
        const transactions = localFallbackParse(text, safeToday, defaultType);
        return {
            source: 'local-fallback',
            model: 'local-rule-parser',
            notice: 'GEMINI_API_KEY is not configured in backend/.env. Showing local preview extraction — add your key for live Gemini AI accuracy.',
            transactions,
            summary: transactions.length > 0
                ? `Extracted ${transactions.length} transaction${transactions.length === 1 ? '' : 's'} using local preview parser.`
                : 'No transaction amount found. Try including an amount like "Spent 250 on lunch yesterday".'
        };
    }

    const systemPrompt = `You are a precise financial transaction extraction assistant for an Expense Tracker app.
Extract every transaction mentioned in the user's natural language message and output valid JSON matching the schema.

Rules:
- Today's date is ${safeToday}. Resolve relative dates like "today", "yesterday", "last Friday", "on the 1st" relative to ${safeToday} in YYYY-MM-DD format.
- Default currency is ${currency}. Extract the numeric amount only (convert "2k" to 2000, "1.5k" to 1500, strip currency symbols/commas).
- Determine whether each item is "expense" or "income". If ambiguous, default to "${defaultType}".
- For expense items, category MUST be one of: ${EXPENSE_CATEGORIES.join(', ')}.
- For income items, category MUST be one of: ${INCOME_CATEGORIES.join(', ')}.
- Write a clean, concise title (2-5 words, title-cased, e.g., "DMart Groceries", "Netflix Subscription", "Freelance UI Project").
- Write a short, helpful description preserving key context (merchant, purpose, payment note).
- Provide a confidence score from 0.0 to 1.0.`;

    const responseSchema = {
        type: 'object',
        properties: {
            transactions: {
                type: 'array',
                items: {
                    type: 'object',
                    properties: {
                        type: { type: 'string', enum: ['expense', 'income'] },
                        title: { type: 'string' },
                        amount: { type: 'number' },
                        category: { type: 'string' },
                        date: { type: 'string', description: 'YYYY-MM-DD format' },
                        description: { type: 'string' },
                        confidence: { type: 'number' }
                    },
                    required: ['type', 'title', 'amount', 'category', 'date', 'description', 'confidence']
                }
            },
            summary: { type: 'string' }
        },
        required: ['transactions', 'summary']
    };

    const { parsed, model } = await callGeminiJSON({
        systemPrompt,
        userPrompt: `Extract transaction details from this text:\n"${text}"`,
        responseSchema
    });

    const transactions = Array.isArray(parsed.transactions)
        ? parsed.transactions
            .map(item => sanitizeTransaction(item, safeToday, defaultType))
            .filter(item => item.amount > 0)
        : [];

    return {
        source: 'gemini',
        model,
        transactions,
        summary: parsed.summary || `Extracted ${transactions.length} transaction${transactions.length === 1 ? '' : 's'}.`
    };
}

function computeMonthlyStats({ incomes = [], expenses = [], budget = 0, month }) {
    const monthIncomes = incomes.filter(i => getItemMonth(i) === month);
    const monthExpenses = expenses.filter(e => getItemMonth(e) === month);

    const prevMonth = shiftMonth(month, -1);
    const prevExpenses = expenses.filter(e => getItemMonth(e) === prevMonth);

    const totalIncome = monthIncomes.reduce((acc, i) => acc + (parseFloat(i.amount) || 0), 0);
    const totalExpense = monthExpenses.reduce((acc, e) => acc + (parseFloat(e.amount) || 0), 0);
    const prevMonthExpense = prevExpenses.reduce((acc, e) => acc + (parseFloat(e.amount) || 0), 0);
    const netBalance = totalIncome - totalExpense;
    const savingsRate = totalIncome > 0 ? Math.round((netBalance / totalIncome) * 100) : 0;
    const budgetUtilization = budget > 0 ? Math.round((totalExpense / budget) * 100) : null;
    const monthOverMonthChangePct = prevMonthExpense > 0
        ? Math.round(((totalExpense - prevMonthExpense) / prevMonthExpense) * 100)
        : null;

    const catMap = {};
    monthExpenses.forEach(e => {
        const cat = (e.category || 'other').toLowerCase();
        if (!catMap[cat]) catMap[cat] = { category: cat, amount: 0, count: 0 };
        catMap[cat].amount += parseFloat(e.amount) || 0;
        catMap[cat].count += 1;
    });

    const categoryBreakdown = Object.values(catMap)
        .map(c => ({
            ...c,
            amount: Number(c.amount.toFixed(2)),
            sharePct: totalExpense > 0 ? Math.round((c.amount / totalExpense) * 100) : 0
        }))
        .sort((a, b) => b.amount - a.amount);

    const sortedExpenses = [...monthExpenses].sort((a, b) => (parseFloat(b.amount) || 0) - (parseFloat(a.amount) || 0));
    const topExpense = sortedExpenses[0]
        ? {
            title: sortedExpenses[0].title,
            amount: Number((parseFloat(sortedExpenses[0].amount) || 0).toFixed(2)),
            category: sortedExpenses[0].category || 'other',
            date: sortedExpenses[0].date
        }
        : null;

    // Detect recurring candidates (subscriptions or repeated titles)
    const titleCounts = {};
    monthExpenses.forEach(e => {
        const key = String(e.title || '').trim().toLowerCase();
        if (!key) return;
        titleCounts[key] = (titleCounts[key] || 0) + 1;
    });
    const recurringCandidates = monthExpenses
        .filter(e => e.category === 'subscriptions' || titleCounts[String(e.title || '').trim().toLowerCase()] >= 2)
        .map(e => `${e.title} (${e.category})`)
        .filter((v, idx, arr) => arr.indexOf(v) === idx)
        .slice(0, 5);

    return {
        month,
        prevMonth,
        totalIncome: Number(totalIncome.toFixed(2)),
        totalExpense: Number(totalExpense.toFixed(2)),
        prevMonthExpense: Number(prevMonthExpense.toFixed(2)),
        monthOverMonthChangePct,
        netBalance: Number(netBalance.toFixed(2)),
        savingsRate,
        budget: Number((parseFloat(budget) || 0).toFixed(2)),
        budgetUtilization,
        incomeCount: monthIncomes.length,
        expenseCount: monthExpenses.length,
        transactionCount: monthIncomes.length + monthExpenses.length,
        categoryBreakdown,
        topExpense,
        recurringCandidates,
        sampleExpenses: sortedExpenses.slice(0, 12).map(e => ({
            title: e.title,
            amount: parseFloat(e.amount) || 0,
            category: e.category || 'other',
            date: e.date ? String(e.date).slice(0, 10) : ''
        })),
        sampleIncomes: monthIncomes.slice(0, 8).map(i => ({
            title: i.title,
            amount: parseFloat(i.amount) || 0,
            category: i.category || 'other',
            date: i.date ? String(i.date).slice(0, 10) : ''
        }))
    };
}

function buildLocalFallbackInsights(stats, currency, userName) {
    const topCat = stats.categoryBreakdown[0];
    let score = 70;
    if (stats.savingsRate >= 30) score += 20;
    else if (stats.savingsRate >= 15) score += 10;
    else if (stats.savingsRate < 0) score -= 25;
    else if (stats.savingsRate < 10) score -= 10;

    if (stats.budgetUtilization !== null) {
        if (stats.budgetUtilization > 100) score -= 18;
        else if (stats.budgetUtilization >= 80) score -= 8;
        else score += 8;
    }
    score = Math.max(15, Math.min(98, Math.round(score)));

    const healthLabel = score >= 80 ? 'Excellent' : score >= 65 ? 'Good' : score >= 45 ? 'Needs Attention' : 'Critical';

    const spendingHighlights = [];
    if (topCat) {
        spendingHighlights.push({
            title: `Top Category: ${topCat.category.charAt(0).toUpperCase() + topCat.category.slice(1)}`,
            detail: `${currency}${topCat.amount.toLocaleString()} (${topCat.sharePct}% of monthly spending across ${topCat.count} transaction${topCat.count === 1 ? '' : 's'}).`,
            severity: topCat.sharePct >= 45 ? 'warning' : 'info'
        });
    }
    spendingHighlights.push({
        title: stats.savingsRate >= 20 ? 'Strong Savings Pace' : stats.savingsRate >= 0 ? 'Moderate Savings Buffer' : 'Spending Exceeded Income',
        detail: `You retained ${stats.savingsRate}% of your ${currency}${stats.totalIncome.toLocaleString()} income (${currency}${stats.netBalance.toLocaleString()} net).`,
        severity: stats.savingsRate >= 20 ? 'positive' : stats.savingsRate >= 0 ? 'warning' : 'danger'
    });
    if (stats.budgetUtilization !== null) {
        spendingHighlights.push({
            title: stats.budgetUtilization > 100 ? 'Monthly Budget Exceeded' : 'Budget Utilization',
            detail: `Spent ${stats.budgetUtilization}% of your ${currency}${stats.budget.toLocaleString()} monthly budget target.`,
            severity: stats.budgetUtilization > 100 ? 'danger' : stats.budgetUtilization >= 80 ? 'warning' : 'positive'
        });
    }
    if (stats.topExpense) {
        spendingHighlights.push({
            title: `Largest Single Expense`,
            detail: `"${stats.topExpense.title}" cost ${currency}${stats.topExpense.amount.toLocaleString()} (${stats.topExpense.category}).`,
            severity: 'info'
        });
    }

    const recommendations = [];
    if (topCat) {
        const estSave = Math.max(1, Math.round(topCat.amount * 0.15));
        recommendations.push({
            title: `Trim ${topCat.category.charAt(0).toUpperCase() + topCat.category.slice(1)} Spend by 15%`,
            action: `Set a weekly mini-cap on ${topCat.category} since it drives ${topCat.sharePct}% of this month's expenses.`,
            estimatedMonthlySavings: estSave,
            priority: topCat.sharePct >= 40 ? 'high' : 'medium',
            category: topCat.category
        });
    }
    if (stats.recurringCandidates.length > 0) {
        const subCat = stats.categoryBreakdown.find(c => c.category === 'subscriptions');
        recommendations.push({
            title: 'Audit Recurring Expenses & Subscriptions',
            action: `Review recurring items (${stats.recurringCandidates.slice(0, 3).join(', ')}) and cancel or downgrade unused plans.`,
            estimatedMonthlySavings: subCat ? Math.max(1, Math.round(subCat.amount * 0.25)) : Math.round(stats.totalExpense * 0.05),
            priority: 'medium',
            category: 'subscriptions'
        });
    }
    if (stats.savingsRate < 20 && stats.totalIncome > 0) {
        const target = Math.round(stats.totalIncome * 0.2);
        const gap = Math.max(0, target - stats.netBalance);
        recommendations.push({
            title: 'Aim for the 20% Savings Rule',
            action: `Automate transferring ${currency}${Math.round(target / 4).toLocaleString()}/week right after payday to close the ${currency}${gap.toLocaleString()} gap toward a 20% savings rate.`,
            estimatedMonthlySavings: gap,
            priority: 'high',
            category: 'savings'
        });
    } else {
        recommendations.push({
            title: 'Put Surplus Balance to Work',
            action: `Allocate a portion of your ${currency}${Math.max(0, stats.netBalance).toLocaleString()} surplus into an emergency fund or low-cost index investment.`,
            estimatedMonthlySavings: Math.round(Math.max(0, stats.totalExpense * 0.05)),
            priority: 'low',
            category: 'investment'
        });
    }

    const budgetAdvice = stats.budget > 0
        ? (stats.budgetUtilization > 100
            ? `You overshot your ${currency}${stats.budget.toLocaleString()} budget by ${currency}${(stats.totalExpense - stats.budget).toLocaleString()}. Consider tightening discretionary categories or adjusting the target realistically for next month.`
            : `You stayed within your ${currency}${stats.budget.toLocaleString()} budget (${stats.budgetUtilization}% used). Keep tracking daily expenses to preserve the remaining ${currency}${Math.max(0, stats.budget - stats.totalExpense).toLocaleString()}.`)
        : (stats.totalExpense > 0
            ? `You haven't set a monthly budget yet. Based on this month's ${currency}${stats.totalExpense.toLocaleString()} spend, a starter target of ${currency}${Math.round(stats.totalExpense * 0.95).toLocaleString()} on the Dashboard will help flag overspending early.`
            : 'Set a monthly budget target on the Dashboard to unlock pacing alerts.');

    return {
        healthScore: score,
        healthLabel,
        headline: `${userName ? `${userName}, y` : 'Y'}our ${stats.month} finances look ${healthLabel.toLowerCase()} with a ${stats.savingsRate}% savings rate.`,
        summary: `In ${stats.month}, you recorded ${currency}${stats.totalIncome.toLocaleString()} in income and ${currency}${stats.totalExpense.toLocaleString()} in expenses across ${stats.transactionCount} transactions.${topCat ? ` ${topCat.category.charAt(0).toUpperCase() + topCat.category.slice(1)} was your largest spending area at ${topCat.sharePct}%.` : ''}`,
        spendingHighlights: spendingHighlights.slice(0, 4),
        recommendations: recommendations.slice(0, 4),
        budgetAdvice,
        nextMonthTip: 'Use the AI Quick Entry bar right after purchases so categories and spending trends stay accurate all month.'
    };
}

async function generateInsightsWithAI({ incomes = [], expenses = [], budget = 0, currency = '$', month, userName = '' }) {
    const safeMonth = /^\d{4}-\d{2}$/.test(month || '') ? month : formatISODate(new Date()).slice(0, 7);
    const stats = computeMonthlyStats({ incomes, expenses, budget, month: safeMonth });

    // Never return internal sample arrays to the client
    const { sampleExpenses, sampleIncomes, ...publicStats } = stats;

    if (stats.transactionCount === 0) {
        return {
            source: isGeminiConfigured() ? 'gemini' : 'local-fallback',
            model: isGeminiConfigured() ? getModel() : 'local-rule-analyzer',
            month: safeMonth,
            stats: publicStats,
            insights: {
                healthScore: 0,
                healthLabel: 'No Data Yet',
                headline: `No transactions recorded for ${safeMonth}`,
                summary: 'Add at least one income or expense (try the natural-language Quick Entry tool!) to generate personalized AI spending insights and recommendations.',
                spendingHighlights: [],
                recommendations: [
                    {
                        title: 'Log Your First Monthly Entries',
                        action: 'Record your regular income, bills, and daily purchases using the Quick AI Entry bar or manual forms.',
                        estimatedMonthlySavings: 0,
                        priority: 'medium',
                        category: 'other'
                    }
                ],
                budgetAdvice: stats.budget > 0
                    ? `Your monthly budget is set to ${currency}${stats.budget.toLocaleString()}. Start logging expenses to track utilization.`
                    : 'Set a monthly budget target on the Dashboard to receive real-time pacing alerts.',
                nextMonthTip: 'Consistent tracking for just 2 weeks gives Gemini enough context to pinpoint high-impact savings opportunities.'
            }
        };
    }

    if (!isGeminiConfigured()) {
        return {
            source: 'local-fallback',
            model: 'local-rule-analyzer',
            notice: 'GEMINI_API_KEY is not configured in backend/.env. Showing local analytics preview — add your key for live Gemini AI recommendations.',
            month: safeMonth,
            stats: publicStats,
            insights: buildLocalFallbackInsights(stats, currency, userName)
        };
    }

    const systemPrompt = `You are an empathetic, sharp personal finance advisor inside an Expense Tracker web app.
Analyze the user's exact monthly financial summary and produce personalized, concrete, encouraging spending insights and actionable recommendations in strict JSON.

Rules:
- ALWAYS use the exact currency symbol "${currency}" and exact figures provided — NEVER invent or distort totals.
- Address the user naturally${userName ? ` (name: ${userName})` : ''}.
- Reference specific categories, titles, and percentages from the data.
- Each recommendation must include a realistic numeric estimatedMonthlySavings (>= 0, in ${currency}).
- Keep copy crisp, scannable, and practical (no fluff).`;

    const responseSchema = {
        type: 'object',
        properties: {
            healthScore: { type: 'integer', description: '0 to 100 overall financial health score for this month' },
            healthLabel: { type: 'string', enum: ['Excellent', 'Good', 'Needs Attention', 'Critical'] },
            headline: { type: 'string' },
            summary: { type: 'string' },
            spendingHighlights: {
                type: 'array',
                items: {
                    type: 'object',
                    properties: {
                        title: { type: 'string' },
                        detail: { type: 'string' },
                        severity: { type: 'string', enum: ['positive', 'warning', 'danger', 'info'] }
                    },
                    required: ['title', 'detail', 'severity']
                }
            },
            recommendations: {
                type: 'array',
                items: {
                    type: 'object',
                    properties: {
                        title: { type: 'string' },
                        action: { type: 'string' },
                        estimatedMonthlySavings: { type: 'number' },
                        priority: { type: 'string', enum: ['high', 'medium', 'low'] },
                        category: { type: 'string' }
                    },
                    required: ['title', 'action', 'estimatedMonthlySavings', 'priority', 'category']
                }
            },
            budgetAdvice: { type: 'string' },
            nextMonthTip: { type: 'string' }
        },
        required: [
            'healthScore',
            'healthLabel',
            'headline',
            'summary',
            'spendingHighlights',
            'recommendations',
            'budgetAdvice',
            'nextMonthTip'
        ]
    };

    const userPrompt = `Analyze this user's monthly finances for ${safeMonth} (currency: ${currency}):
${JSON.stringify(stats, null, 2)}

Provide 3-4 spendingHighlights and 3-4 prioritized recommendations with realistic estimatedMonthlySavings.`;

    const { parsed, model } = await callGeminiJSON({
        systemPrompt,
        userPrompt,
        responseSchema
    });

    const sanitizedInsights = {
        healthScore: Math.max(0, Math.min(100, Math.round(Number(parsed.healthScore) || 0))),
        healthLabel: ['Excellent', 'Good', 'Needs Attention', 'Critical'].includes(parsed.healthLabel)
            ? parsed.healthLabel
            : 'Good',
        headline: String(parsed.headline || '').trim(),
        summary: String(parsed.summary || '').trim(),
        spendingHighlights: Array.isArray(parsed.spendingHighlights) ? parsed.spendingHighlights.slice(0, 5) : [],
        recommendations: Array.isArray(parsed.recommendations)
            ? parsed.recommendations.slice(0, 5).map(r => ({
                title: String(r.title || '').trim(),
                action: String(r.action || '').trim(),
                estimatedMonthlySavings: Math.max(0, Math.round(Number(r.estimatedMonthlySavings) || 0)),
                priority: ['high', 'medium', 'low'].includes(r.priority) ? r.priority : 'medium',
                category: String(r.category || 'other').toLowerCase()
            }))
            : [],
        budgetAdvice: String(parsed.budgetAdvice || '').trim(),
        nextMonthTip: String(parsed.nextMonthTip || '').trim()
    };

    return {
        source: 'gemini',
        model,
        month: safeMonth,
        stats: publicStats,
        insights: sanitizedInsights
    };
}

module.exports = {
    EXPENSE_CATEGORIES,
    INCOME_CATEGORIES,
    isGeminiConfigured,
    getModel,
    parseTransactionsWithAI,
    generateInsightsWithAI
};
