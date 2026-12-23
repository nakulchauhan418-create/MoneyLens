import React, { useContext, useState, useEffect, useRef } from "react"
import axios from "axios"

const BASE_URL = "http://localhost:5000/api/v1/";

const GlobalContext = React.createContext()

export const CURRENCY_META = {
    '$': { symbol: '$', code: 'USD', name: 'US Dollar', icon: 'fa-dollar-sign' },
    '₹': { symbol: '₹', code: 'INR', name: 'Indian Rupee', icon: 'fa-indian-rupee-sign' },
    '€': { symbol: '€', code: 'EUR', name: 'Euro', icon: 'fa-euro-sign' },
    '£': { symbol: '£', code: 'GBP', name: 'British Pound', icon: 'fa-sterling-sign' },
};

const getUserIncomeKey = (email) => `expense_tracker_incomes_${(email || 'guest').toLowerCase()}`;
const getUserExpenseKey = (email) => `expense_tracker_expenses_${(email || 'guest').toLowerCase()}`;
const getUserCurrencyKey = (email) => `expense_tracker_currency_${(email || 'guest').toLowerCase()}`;
const getUserBudgetKey = (email) => `expense_tracker_budget_${(email || 'guest').toLowerCase()}`;

export const GlobalProvider = ({children}) => {

    const [user, setUser] = useState(() => {
        try {
            const savedUser = localStorage.getItem("expense_tracker_user");
            return savedUser ? JSON.parse(savedUser) : null;
        } catch {
            return null;
        }
    })

    const [theme, setTheme] = useState(() => {
        try {
            return localStorage.getItem('expense_tracker_theme') || 'light';
        } catch {
            return 'light';
        }
    })

    const [toast, setToast] = useState({ message: '', type: 'success', visible: false });
    const toastTimeoutRef = useRef(null);

    const showToast = (message, type = 'success') => {
        if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
        setToast({ message, type, visible: true });
        toastTimeoutRef.current = setTimeout(() => {
            setToast(prev => ({ ...prev, visible: false }));
        }, 3500);
    };

    const closeToast = () => {
        if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
        setToast(prev => ({ ...prev, visible: false }));
    };

    const toggleTheme = () => {
        const next = theme === 'light' ? 'dark' : 'light';
        setTheme(next);
        try {
            localStorage.setItem('expense_tracker_theme', next);
        } catch (e) {
            console.error(e);
        }
        showToast(`Switched to ${next === 'dark' ? 'Dark' : 'Light'} Mode`, 'info');
    };

    useEffect(() => {
        document.body.setAttribute('data-theme', theme);
    }, [theme]);

    const [currency, setCurrency] = useState(() => {
        try {
            const savedUser = localStorage.getItem("expense_tracker_user");
            const parsedUser = savedUser ? JSON.parse(savedUser) : null;
            if (parsedUser && parsedUser.email) {
                return localStorage.getItem(getUserCurrencyKey(parsedUser.email)) || "$";
            }
            return "$";
        } catch {
            return "$";
        }
    })

    const [budget, setBudget] = useState(() => {
        try {
            const savedUser = localStorage.getItem("expense_tracker_user");
            const parsedUser = savedUser ? JSON.parse(savedUser) : null;
            if (parsedUser && parsedUser.email) {
                return parseFloat(localStorage.getItem(getUserBudgetKey(parsedUser.email))) || 0;
            }
            return 0;
        } catch {
            return 0;
        }
    })

    const [incomes, setIncomes] = useState(() => {
        try {
            const savedUser = localStorage.getItem("expense_tracker_user");
            const parsedUser = savedUser ? JSON.parse(savedUser) : null;
            if (parsedUser && parsedUser.email) {
                const local = localStorage.getItem(getUserIncomeKey(parsedUser.email));
                return local ? JSON.parse(local) : [];
            }
            return [];
        } catch {
            return [];
        }
    })

    const [expenses, setExpenses] = useState(() => {
        try {
            const savedUser = localStorage.getItem("expense_tracker_user");
            const parsedUser = savedUser ? JSON.parse(savedUser) : null;
            if (parsedUser && parsedUser.email) {
                const local = localStorage.getItem(getUserExpenseKey(parsedUser.email));
                return local ? JSON.parse(local) : [];
            }
            return [];
        } catch {
            return [];
        }
    })

    const [error, setError] = useState(null)
    const [currencyWarning, setCurrencyWarning] = useState(null)
    const [aiStatus, setAiStatus] = useState({ configured: false, model: 'gemini-3.5-flash-lite', checked: false })

    const refreshAIStatus = async () => {
        try {
            const res = await axios.get(`${BASE_URL}ai/status`);
            setAiStatus({
                configured: Boolean(res.data?.configured),
                model: res.data?.model || 'gemini-3.5-flash-lite',
                checked: true
            });
        } catch {
            setAiStatus({ configured: false, model: 'gemini-3.5-flash-lite', checked: true });
        }
    };

    useEffect(() => {
        refreshAIStatus();
    }, []);

    // Determine the currency locked by existing transactions (null when account has no entries yet)
    const allUserTransactions = [...incomes, ...expenses];
    const hasTransactions = allUserTransactions.length > 0;
    const lockedCurrency = hasTransactions
        ? (allUserTransactions.find(t => t.currency && CURRENCY_META[t.currency])?.currency || currency)
        : null;

    const closeCurrencyWarning = () => setCurrencyWarning(null);

    const changeCurrency = (newCurr) => {
        if (newCurr === currency) return;

        // Enforce single-currency consistency when transactions already exist
        if (lockedCurrency && newCurr !== lockedCurrency) {
            setCurrencyWarning({
                visible: true,
                currentCurrency: lockedCurrency,
                requestedCurrency: newCurr,
                incomeCount: incomes.length,
                expenseCount: expenses.length
            });
            return;
        }

        setCurrency(newCurr);
        if (user && user.email) {
            try {
                localStorage.setItem(getUserCurrencyKey(user.email), newCurr);
            } catch (e) {
                console.error(e);
            }
        }
        const meta = CURRENCY_META[newCurr];
        showToast(`Currency set to ${meta ? `${meta.name} (${meta.symbol})` : newCurr}`, 'info');
    };

    const updateBudget = (newBudget) => {
        const parsed = parseFloat(newBudget) || 0;
        setBudget(parsed);
        if (user && user.email) {
            try {
                localStorage.setItem(getUserBudgetKey(user.email), parsed.toString());
            } catch (e) {
                console.error(e);
            }
        }
        showToast(`Monthly budget set to ${currency}${parsed.toLocaleString()}`, 'success');
    };

    // Remove legacy unpartitioned keys if present
    useEffect(() => {
        try {
            localStorage.removeItem("expense_tracker_incomes");
            localStorage.removeItem("expense_tracker_expenses");
        } catch (e) {
            console.error(e);
        }
    }, []);

    // Load data when user changes
    useEffect(() => {
        if (user && user.email) {
            try {
                const userIncomes = localStorage.getItem(getUserIncomeKey(user.email));
                setIncomes(userIncomes ? JSON.parse(userIncomes) : []);
            } catch {
                setIncomes([]);
            }

            try {
                const userExpenses = localStorage.getItem(getUserExpenseKey(user.email));
                setExpenses(userExpenses ? JSON.parse(userExpenses) : []);
            } catch {
                setExpenses([]);
            }

            try {
                const userCurr = localStorage.getItem(getUserCurrencyKey(user.email)) || "$";
                setCurrency(userCurr);
            } catch {
                setCurrency("$");
            }

            try {
                const userBudg = parseFloat(localStorage.getItem(getUserBudgetKey(user.email))) || 0;
                setBudget(userBudg);
            } catch {
                setBudget(0);
            }

            getIncomes(user.email);
            getExpenses(user.email);
        } else {
            setIncomes([]);
            setExpenses([]);
        }
    }, [user?.email]);

    // Persist per-user changes to localStorage
    useEffect(() => {
        if (user && user.email) {
            try {
                localStorage.setItem(getUserIncomeKey(user.email), JSON.stringify(incomes));
            } catch (e) {
                console.error(e);
            }
        }
    }, [incomes, user?.email]);

    useEffect(() => {
        if (user && user.email) {
            try {
                localStorage.setItem(getUserExpenseKey(user.email), JSON.stringify(expenses));
            } catch (e) {
                console.error(e);
            }
        }
    }, [expenses, user?.email]);

    const login = (email, password, demoName) => {
        if (demoName) {
            const rawAccounts = localStorage.getItem("expense_tracker_accounts");
            const accounts = rawAccounts ? JSON.parse(rawAccounts) : [];
            const foundDemo = accounts.find(acc => acc.email && acc.email.toLowerCase() === email.toLowerCase());
            const demoUser = {
                name: foundDemo?.name || demoName,
                email: email,
                avatar: foundDemo?.avatar || null,
                tagline: foundDemo?.tagline || 'Your Money'
            };
            setUser(demoUser);
            localStorage.setItem("expense_tracker_user", JSON.stringify(demoUser));
            showToast(`Welcome back, ${demoUser.name}!`, 'success');
            return true;
        }
        try {
            const rawAccounts = localStorage.getItem("expense_tracker_accounts");
            const accounts = rawAccounts ? JSON.parse(rawAccounts) : [];
            const found = accounts.find(acc => acc.email && acc.email.toLowerCase() === email.toLowerCase() && acc.password === password);
            if (found) {
                const loggedInUser = {
                    name: found.name,
                    email: found.email,
                    avatar: found.avatar || null,
                    tagline: found.tagline || 'Personal Account'
                };
                setUser(loggedInUser);
                localStorage.setItem("expense_tracker_user", JSON.stringify(loggedInUser));
                showToast(`Welcome back, ${loggedInUser.name}!`, 'success');
                return true;
            }
            return false;
        } catch {
            return false;
        }
    };

    const register = (name, email, password) => {
        try {
            const rawAccounts = localStorage.getItem("expense_tracker_accounts");
            const accounts = rawAccounts ? JSON.parse(rawAccounts) : [];
            const exists = accounts.some(acc => acc.email && acc.email.toLowerCase() === email.toLowerCase());
            if (exists) {
                return { success: false, message: "An account with this email already exists." };
            }
            const newAcc = {
                name,
                email,
                password,
                avatar: null,
                tagline: 'Personal Account'
            };
            accounts.push(newAcc);
            localStorage.setItem("expense_tracker_accounts", JSON.stringify(accounts));
            
            // Fresh empty data for new user
            localStorage.setItem(getUserIncomeKey(email), JSON.stringify([]));
            localStorage.setItem(getUserExpenseKey(email), JSON.stringify([]));
            
            setIncomes([]);
            setExpenses([]);
            
            const loggedInUser = {
                name,
                email,
                avatar: null,
                tagline: 'Personal Account'
            };
            setUser(loggedInUser);
            localStorage.setItem("expense_tracker_user", JSON.stringify(loggedInUser));
            showToast('Account created successfully!', 'success');
            return { success: true };
        } catch {
            return { success: false, message: "Error registering account." };
        }
    };

    const updateProfile = ({ name, avatar, tagline }) => {
        if (!user || !user.email) return;

        setUser(prev => {
            const updated = {
                ...prev,
                ...(name !== undefined && { name }),
                ...(avatar !== undefined && { avatar }),
                ...(tagline !== undefined && { tagline }),
            };
            try {
                localStorage.setItem("expense_tracker_user", JSON.stringify(updated));
                const rawAccounts = localStorage.getItem("expense_tracker_accounts");
                if (rawAccounts) {
                    const accounts = JSON.parse(rawAccounts);
                    const newAccounts = accounts.map(acc => {
                        if (acc.email && updated.email && acc.email.toLowerCase() === updated.email.toLowerCase()) {
                            return { ...acc, ...updated };
                        }
                        return acc;
                    });
                    localStorage.setItem("expense_tracker_accounts", JSON.stringify(newAccounts));
                }
            } catch (err) {
                console.error(err);
            }
            return updated;
        });
        showToast('Profile updated successfully!', 'success');
    };

    const logout = () => {
        setUser(null);
        setIncomes([]);
        setExpenses([]);
        try {
            localStorage.removeItem("expense_tracker_user");
        } catch (e) {
            console.error(e);
        }
        showToast('Logged out successfully', 'info');
    };

    // calculate incomes
    const addIncome = async (income, options = {}) => {
        const userEmail = user?.email || 'guest';
        const incomeData = {
            ...income,
            currency,
            userId: userEmail.toLowerCase(),
            amount: parseFloat(income.amount) || 0
        };

        try {
            await axios.post(`${BASE_URL}add-income`, incomeData);
            await getIncomes(userEmail);
            if (!options.silent) {
                showToast(`Income added: +${currency}${incomeData.amount}`, 'success');
            }
            return true;
        } catch (err) {
            const fallbackItem = {
                _id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                ...incomeData,
                type: 'income',
                createdAt: new Date().toISOString()
            };
            setIncomes(prev => [fallbackItem, ...prev]);
            if (!options.silent) {
                showToast(`Income added: +${currency}${incomeData.amount}`, 'success');
            }
            if (err.response?.data?.message) {
                setError(err.response.data.message);
            }
            return false;
        }
    }

    const getIncomes = async (emailOverride) => {
        const userEmail = emailOverride || user?.email || 'guest';
        try {
            const response = await axios.get(`${BASE_URL}get-incomes?userId=${encodeURIComponent(userEmail.toLowerCase())}`);
            if (Array.isArray(response.data)) {
                setIncomes(response.data);
            }
        } catch {
            // Keep local incomes if backend is offline
        }
    }
    
    const deleteIncome = async (id) => {
        const userEmail = user?.email || 'guest';
        try {
            await axios.delete(`${BASE_URL}delete-income/${id}`);
            getIncomes(userEmail);
        } catch {
            setIncomes(prev => prev.filter(item => item._id !== id));
        }
        showToast('Income item removed', 'info');
    }

    const totalIncome = () => {
        let total = 0;
        incomes.forEach((item) => {
            total = total + (parseFloat(item.amount) || 0);
        })
        return total;
    }

    // calculate expenses
    const addExpense = async (expense, options = {}) => {
        const userEmail = user?.email || 'guest';
        const expenseData = {
            ...expense,
            currency,
            userId: userEmail.toLowerCase(),
            amount: parseFloat(expense.amount) || 0
        };

        try {
            await axios.post(`${BASE_URL}add-expense`, expenseData);
            await getExpenses(userEmail);
            if (!options.silent) {
                showToast(`Expense logged: -${currency}${expenseData.amount}`, 'danger');
            }
            return true;
        } catch (err) {
            const fallbackItem = {
                _id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                ...expenseData,
                type: 'expense',
                createdAt: new Date().toISOString()
            };
            setExpenses(prev => [fallbackItem, ...prev]);
            if (!options.silent) {
                showToast(`Expense logged: -${currency}${expenseData.amount}`, 'danger');
            }
            if (err.response?.data?.message) {
                setError(err.response.data.message);
            }
            return false;
        }
    }

    const addTransactionsBatch = async (items = []) => {
        let savedCount = 0;
        for (const item of items) {
            const payload = {
                title: item.title,
                amount: parseFloat(item.amount) || 0,
                category: item.category || 'other',
                description: item.description || item.title,
                date: item.date ? new Date(`${item.date}T12:00:00`).toISOString() : new Date().toISOString()
            };
            if (item.type === 'income') {
                await addIncome(payload, { silent: true });
            } else {
                await addExpense(payload, { silent: true });
            }
            savedCount += 1;
        }
        if (savedCount > 0) {
            showToast(`Saved ${savedCount} AI-extracted transaction${savedCount === 1 ? '' : 's'}!`, 'success');
        }
        return savedCount;
    };

    const parseTransactionAI = async (text, defaultType = 'expense') => {
        const now = new Date();
        const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const response = await axios.post(`${BASE_URL}ai/parse-transaction`, {
            text,
            currency,
            today,
            defaultType
        });
        if (response.data?.source === 'gemini') {
            setAiStatus(prev => ({ ...prev, configured: true, model: response.data.model || prev.model, checked: true }));
        }
        return response.data;
    };

    const generateAIInsights = async (month) => {
        const userEmail = user?.email || 'guest';
        const response = await axios.post(`${BASE_URL}ai/insights`, {
            userId: userEmail.toLowerCase(),
            incomes,
            expenses,
            budget,
            currency,
            month,
            userName: user?.name || ''
        });
        if (response.data?.source === 'gemini') {
            setAiStatus(prev => ({ ...prev, configured: true, model: response.data.model || prev.model, checked: true }));
        }
        return response.data;
    };

    const getExpenses = async (emailOverride) => {
        const userEmail = emailOverride || user?.email || 'guest';
        try {
            const response = await axios.get(`${BASE_URL}get-expenses?userId=${encodeURIComponent(userEmail.toLowerCase())}`);
            if (Array.isArray(response.data)) {
                setExpenses(response.data);
            }
        } catch {
            // Keep local expenses if backend is offline
        }
    }

    const deleteExpense = async (id) => {
        const userEmail = user?.email || 'guest';
        try {
            await axios.delete(`${BASE_URL}delete-expense/${id}`);
            getExpenses(userEmail);
        } catch {
            setExpenses(prev => prev.filter(item => item._id !== id));
        }
        showToast('Expense item removed', 'info');
    }

    const totalExpenses = () => {
        let total = 0;
        expenses.forEach((item) => {
            total = total + (parseFloat(item.amount) || 0);
        })
        return total;
    }

    const totalBalance = () => {
        return totalIncome() - totalExpenses()
    }

    const transactionHistory = () => {
        const history = [...incomes, ...expenses]
        history.sort((a, b) => {
            return new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt)
        })
        return history.slice(0, 4)
    }

    const exportToCSV = () => {
        const allTransactions = [
            ...incomes.map(i => ({ ...i, type: 'Income' })),
            ...expenses.map(e => ({ ...e, type: 'Expense' }))
        ];

        allTransactions.sort((a, b) => new Date(b.date || b.createdAt) - new Date(a.date || a.createdAt));

        const headers = ["Date", "Type", "Title", "Category", "Amount", "Currency", "Description"];
        const rows = allTransactions.map(t => {
            const formattedDate = t.date ? new Date(t.date).toLocaleDateString('en-GB') : '';
            const escapeCsv = (str) => `"${(str || '').toString().replace(/"/g, '""')}"`;
            return [
                escapeCsv(formattedDate),
                escapeCsv(t.type),
                escapeCsv(t.title),
                escapeCsv(t.category),
                t.amount,
                escapeCsv(currency),
                escapeCsv(t.description)
            ].join(',');
        });

        const csvContent = [headers.join(','), ...rows].join('\n');
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        const userName = user?.name ? user.name.replace(/\s+/g, '_') : 'User';
        link.setAttribute('download', `${userName}_Expense_Report_${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        showToast('Statement exported to CSV', 'success');
    };

    return (
        <GlobalContext.Provider value={{
            user,
            login,
            register,
            logout,
            updateProfile,
            theme,
            toggleTheme,
            toast,
            showToast,
            closeToast,
            currency,
            lockedCurrency,
            currencyWarning,
            closeCurrencyWarning,
            changeCurrency,
            budget,
            updateBudget,
            exportToCSV,
            addIncome,
            getIncomes,
            incomes,
            deleteIncome,
            totalIncome,
            addExpense,
            getExpenses,
            deleteExpense,
            totalExpenses,
            expenses,
            totalBalance,
            transactionHistory,
            aiStatus,
            refreshAIStatus,
            parseTransactionAI,
            generateAIInsights,
            addTransactionsBatch,
            error,
            setError
        }}>
            {children}
        </GlobalContext.Provider>
    )
}

export const useGlobalContext = () => {
    return useContext(GlobalContext)
}
