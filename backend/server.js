const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
require('dotenv').config();
const {
    isGeminiConfigured,
    getModel,
    parseTransactionsWithAI,
    generateInsightsWithAI
} = require('./aiService');

const generateId = () => `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

const app = express();
const PORT = process.env.PORT || 5000;

app.use(express.json());
app.use(cors());

// Local JSON storage
const DB_FILE = path.join(__dirname, 'data.json');

const readData = () => {
    try {
        if (!fs.existsSync(DB_FILE)) {
            const initial = { incomes: [], expenses: [] };
            fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
            return initial;
        }
        return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
    } catch {
        return { incomes: [], expenses: [] };
    }
};

const writeData = (data) => {
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
};

// Incomes
app.post('/api/v1/add-income', (req, res) => {
    const { title, amount, category, description, date, userId, currency } = req.body;
    if (!title || !category || !description || !date) {
        return res.status(400).json({ message: 'All fields are required!' });
    }
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
        return res.status(400).json({ message: 'Amount must be a positive number!' });
    }
    const data = readData();
    const newIncome = {
        _id: generateId(),
        userId: (userId || 'guest').toLowerCase(),
        title,
        amount: numAmount,
        category,
        description,
        date,
        ...(currency ? { currency } : {}),
        type: 'income',
        createdAt: new Date().toISOString()
    };
    data.incomes.unshift(newIncome);
    writeData(data);
    res.status(200).json({ message: 'Income Added' });
});

app.get('/api/v1/get-incomes', (req, res) => {
    const userId = (req.query.userId || req.headers['user-id'] || 'guest').toLowerCase();
    const data = readData();
    const userIncomes = data.incomes.filter(item => (item.userId || 'guest').toLowerCase() === userId);
    res.status(200).json(userIncomes);
});

app.delete('/api/v1/delete-income/:id', (req, res) => {
    const { id } = req.params;
    const data = readData();
    data.incomes = data.incomes.filter(item => item._id !== id);
    writeData(data);
    res.status(200).json({ message: 'Income Deleted' });
});

// Expenses
app.post('/api/v1/add-expense', (req, res) => {
    const { title, amount, category, description, date, userId, currency } = req.body;
    if (!title || !category || !description || !date) {
        return res.status(400).json({ message: 'All fields are required!' });
    }
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
        return res.status(400).json({ message: 'Amount must be a positive number!' });
    }
    const data = readData();
    const newExpense = {
        _id: generateId(),
        userId: (userId || 'guest').toLowerCase(),
        title,
        amount: numAmount,
        category,
        description,
        date,
        ...(currency ? { currency } : {}),
        type: 'expense',
        createdAt: new Date().toISOString()
    };
    data.expenses.unshift(newExpense);
    writeData(data);
    res.status(200).json({ message: 'Expense Added' });
});

app.get('/api/v1/get-expenses', (req, res) => {
    const userId = (req.query.userId || req.headers['user-id'] || 'guest').toLowerCase();
    const data = readData();
    const userExpenses = data.expenses.filter(item => (item.userId || 'guest').toLowerCase() === userId);
    res.status(200).json(userExpenses);
});

app.delete('/api/v1/delete-expense/:id', (req, res) => {
    const { id } = req.params;
    const data = readData();
    data.expenses = data.expenses.filter(item => item._id !== id);
    writeData(data);
    res.status(200).json({ message: 'Expense Deleted' });
});

// ================= Gemini AI Endpoints =================
app.get('/api/v1/ai/status', (req, res) => {
    res.status(200).json({
        configured: isGeminiConfigured(),
        model: getModel()
    });
});

app.post('/api/v1/ai/parse-transaction', async (req, res) => {
    try {
        const { text, currency, today, defaultType } = req.body || {};
        if (!text || !String(text).trim()) {
            return res.status(400).json({ message: 'Please enter a transaction description to analyze.' });
        }
        if (String(text).length > 1000) {
            return res.status(400).json({ message: 'Input text is too long (max 1000 characters).' });
        }

        const result = await parseTransactionsWithAI({
            text: String(text).trim(),
            currency: currency || '$',
            todayISO: today,
            defaultType: defaultType === 'income' ? 'income' : 'expense'
        });

        res.status(200).json(result);
    } catch (err) {
        console.error('AI parse error:', err.message);
        res.status(err.status && err.status >= 400 && err.status < 600 ? err.status : 500).json({
            message: err.message || 'Failed to extract transaction details with Gemini AI.'
        });
    }
});

app.post('/api/v1/ai/insights', async (req, res) => {
    try {
        const { userId, incomes, expenses, budget, currency, month, userName } = req.body || {};
        const normalizedUser = (userId || 'guest').toLowerCase();

        // Use client-supplied transactions if provided (keeps localStorage-only users in sync),
        // otherwise read user's isolated records from data.json.
        const data = readData();
        const userIncomes = Array.isArray(incomes)
            ? incomes
            : data.incomes.filter(item => (item.userId || 'guest').toLowerCase() === normalizedUser);
        const userExpenses = Array.isArray(expenses)
            ? expenses
            : data.expenses.filter(item => (item.userId || 'guest').toLowerCase() === normalizedUser);

        const result = await generateInsightsWithAI({
            incomes: userIncomes,
            expenses: userExpenses,
            budget: parseFloat(budget) || 0,
            currency: currency || '$',
            month,
            userName: userName || ''
        });

        res.status(200).json(result);
    } catch (err) {
        console.error('AI insights error:', err.message);
        res.status(err.status && err.status >= 400 && err.status < 600 ? err.status : 500).json({
            message: err.message || 'Failed to generate AI spending insights.'
        });
    }
});

app.listen(PORT, () => {
    console.log('Server is listening on port:', PORT);
});
