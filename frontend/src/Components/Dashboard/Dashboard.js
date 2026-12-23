import React, { useEffect, useState, useMemo } from 'react'
import styled from 'styled-components'
import { useGlobalContext } from '../../context/globalContext';
import { InnerLayout } from '../../styles/Layout';
import Chart from '../Chart/Chart';
import History from '../../History/History';

// Dignified corporate blue & slate palette for category charts
const CATEGORY_COLORS = {
    rent: '#1e3a8a',
    fuel: '#0284c7',
    utilities: '#0ea5e9',
    maintenance: '#334155',
    education: '#1d4ed8',
    groceries: '#2563eb',
    health: '#0369a1',
    subscriptions: '#3b82f6',
    takeaways: '#60a5fa',
    clothing: '#475569',
    travelling: '#64748b',
    other: '#94a3b8'
};

function Dashboard({ setActive }) {
    const {
        totalExpenses,
        incomes,
        expenses,
        totalIncome,
        totalBalance,
        getIncomes,
        getExpenses,
        currency,
        budget,
        updateBudget,
        exportToCSV
    } = useGlobalContext()

    const [editingBudget, setEditingBudget] = useState(false)
    const [budgetVal, setBudgetVal] = useState(budget || '')

    useEffect(() => {
        getIncomes()
        getExpenses()
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        setBudgetVal(budget || '')
    }, [budget])

    const handleSaveBudget = (e) => {
        e.preventDefault()
        updateBudget(budgetVal)
        setEditingBudget(false)
    }

    const expensesTotal = totalExpenses()
    const spentPercentage = budget > 0 ? (expensesTotal / budget) * 100 : 0
    const netBalance = totalBalance()
    const totalEarned = totalIncome()
    const savingsRate = totalEarned > 0 ? Math.max(0, ((netBalance / totalEarned) * 100)).toFixed(0) : 0

    const categoryBreakdown = useMemo(() => {
        if (expenses.length === 0) return []
        const catMap = {}
        expenses.forEach(e => {
            const cat = e.category || 'other'
            catMap[cat] = (catMap[cat] || 0) + (parseFloat(e.amount) || 0)
        })
        const total = Object.values(catMap).reduce((a, b) => a + b, 0)
        return Object.entries(catMap)
            .map(([cat, amt]) => ({
                category: cat,
                amount: amt,
                percentage: total > 0 ? (amt / total) * 100 : 0,
                color: CATEGORY_COLORS[cat] || '#2563eb'
            }))
            .sort((a, b) => b.amount - a.amount)
            .slice(0, 5)
    }, [expenses])

    return (
        <DashboardStyled>
            <InnerLayout>
                <div className="dashboard-header">
                    <div>
                        <h1>Financial Overview</h1>
                        <p className="subtitle">Summary of balances, cash flow trends, and monthly budget status</p>
                    </div>
                    <div className="header-actions">
                        {setActive && (
                            <button className="secondary-btn" type="button" onClick={() => setActive(5)}>
                                <i className="fa-solid fa-wand-magic-sparkles"></i> AI Insights
                            </button>
                        )}
                        <button className="primary-btn" type="button" onClick={exportToCSV}>
                            <i className="fa-solid fa-file-arrow-down"></i> Export CSV
                        </button>
                    </div>
                </div>

                {budget > 0 && spentPercentage >= 100 && (
                    <div className="budget-alert danger">
                        <i className="fa-solid fa-triangle-exclamation"></i>
                        <span><strong>Budget Exceeded:</strong> You have spent {spentPercentage.toFixed(0)}% ({currency}{expensesTotal.toLocaleString()}) of your {currency}{budget.toLocaleString()} monthly budget (overrun: {currency}{(expensesTotal - budget).toFixed(2)}).</span>
                    </div>
                )}
                {budget > 0 && spentPercentage >= 80 && spentPercentage < 100 && (
                    <div className="budget-alert warning">
                        <i className="fa-solid fa-circle-info"></i>
                        <span><strong>Budget Notice:</strong> You have used {spentPercentage.toFixed(0)}% of your monthly budget ({currency}{expensesTotal.toLocaleString()} of {currency}{budget.toLocaleString()}).</span>
                    </div>
                )}

                {/* Executive 4-Card KPI Strip */}
                <div className="kpi-grid">
                    <div className="metric-card">
                        <div className="card-top">
                            <span className="card-title">Total Income</span>
                            <span className="card-icon blue"><i className="fa-solid fa-arrow-trend-up"></i></span>
                        </div>
                        <p className="card-value num">
                            <span className="curr">{currency}</span>{totalEarned.toLocaleString()}
                        </p>
                        <span className="card-meta">{incomes.length} recorded inflow{incomes.length === 1 ? '' : 's'}</span>
                    </div>

                    <div className="metric-card">
                        <div className="card-top">
                            <span className="card-title">Total Expenses</span>
                            <span className="card-icon red"><i className="fa-solid fa-arrow-trend-down"></i></span>
                        </div>
                        <p className="card-value num">
                            <span className="curr">{currency}</span>{expensesTotal.toLocaleString()}
                        </p>
                        <span className="card-meta">{expenses.length} recorded outflow{expenses.length === 1 ? '' : 's'}</span>
                    </div>

                    <div className="metric-card">
                        <div className="card-top">
                            <span className="card-title">Net Balance</span>
                            <span className={`savings-badge ${netBalance >= 0 ? 'pos' : 'neg'}`}>
                                {savingsRate}% saved
                            </span>
                        </div>
                        <p className={`card-value num ${netBalance >= 0 ? 'positive' : 'negative'}`}>
                            <span className="curr">{currency}</span>{netBalance.toLocaleString()}
                        </p>
                        <span className="card-meta">Income minus total expenses</span>
                    </div>

                    <div className="metric-card budget-card">
                        <div className="card-top">
                            <span className="card-title">Monthly Budget</span>
                            <button
                                type="button"
                                className="edit-budget-btn"
                                onClick={() => setEditingBudget(!editingBudget)}
                            >
                                {editingBudget ? 'Cancel' : (budget > 0 ? 'Edit' : 'Set target')}
                            </button>
                        </div>

                        {editingBudget ? (
                            <form className="budget-form" onSubmit={handleSaveBudget}>
                                <input
                                    type="number"
                                    placeholder={`Target (${currency})`}
                                    value={budgetVal}
                                    onChange={(e) => setBudgetVal(e.target.value)}
                                    autoFocus
                                />
                                <button type="submit">Save</button>
                            </form>
                        ) : (
                            <>
                                <p className="card-value num">
                                    <span className="curr">{currency}</span>{budget > 0 ? parseFloat(budget).toLocaleString() : '0'}
                                </p>
                                {budget > 0 ? (
                                    <div className="progress-con">
                                        <div className="progress-bar-bg">
                                            <div
                                                className={`progress-bar-fill ${spentPercentage >= 100 ? 'danger' : (spentPercentage >= 80 ? 'warning' : 'safe')}`}
                                                style={{ width: `${Math.min(spentPercentage, 100)}%` }}
                                            ></div>
                                        </div>
                                        <div className="progress-labels">
                                            <span>{spentPercentage.toFixed(0)}% used</span>
                                            <span>{currency}{Math.max(0, budget - expensesTotal).toFixed(0)} remaining</span>
                                        </div>
                                    </div>
                                ) : (
                                    <span className="card-meta">No monthly target configured</span>
                                )}
                            </>
                        )}
                    </div>
                </div>

                {/* Main Analytics Grid */}
                <div className="main-grid">
                    <div className="left-col">
                        <div className="chart-wrapper">
                            <Chart />
                        </div>

                        <div className="ranges-row">
                            <div className="range-card">
                                <h3 className="range-title">Income Range</h3>
                                <div className="range-values">
                                    <div className="range-item">
                                        <span className="tag">Minimum</span>
                                        <span className="val num">{currency}{incomes.length > 0 ? Math.min(...incomes.map(item => item.amount)).toLocaleString() : 0}</span>
                                    </div>
                                    <div className="divider"></div>
                                    <div className="range-item">
                                        <span className="tag">Maximum</span>
                                        <span className="val num accent">{currency}{incomes.length > 0 ? Math.max(...incomes.map(item => item.amount)).toLocaleString() : 0}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="range-card">
                                <h3 className="range-title">Expense Range</h3>
                                <div className="range-values">
                                    <div className="range-item">
                                        <span className="tag">Minimum</span>
                                        <span className="val num">{currency}{expenses.length > 0 ? Math.min(...expenses.map(item => item.amount)).toLocaleString() : 0}</span>
                                    </div>
                                    <div className="divider"></div>
                                    <div className="range-item">
                                        <span className="tag">Maximum</span>
                                        <span className="val num accent">{currency}{expenses.length > 0 ? Math.max(...expenses.map(item => item.amount)).toLocaleString() : 0}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div className="right-col">
                        <History />

                        <div className="breakdown-card">
                            <div className="card-header-row">
                                <h3>Spending by Category</h3>
                                <span className="subtle-badge">Top {categoryBreakdown.length}</span>
                            </div>

                            {categoryBreakdown.length === 0 ? (
                                <p className="no-data">No expense categories recorded yet.</p>
                            ) : (
                                <div className="cat-list">
                                    {categoryBreakdown.map((item) => (
                                        <div key={item.category} className="cat-item">
                                            <div className="cat-meta">
                                                <div className="cat-name">
                                                    <span className="color-dot" style={{ background: item.color }}></span>
                                                    <span className="name-text">{item.category}</span>
                                                </div>
                                                <span className="cat-amount num">
                                                    {currency}{item.amount.toLocaleString()} <span className="pct">({item.percentage.toFixed(0)}%)</span>
                                                </span>
                                            </div>
                                            <div className="cat-progress-bg">
                                                <div
                                                    className="cat-progress-fill"
                                                    style={{ width: `${item.percentage}%`, background: item.color }}
                                                ></div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </InnerLayout>
        </DashboardStyled>
    )
}

const DashboardStyled = styled.div`
    .num {
        font-variant-numeric: tabular-nums;
    }

    .dashboard-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1.5rem;
        flex-wrap: wrap;
        gap: 1rem;
        padding-bottom: 1.25rem;
        border-bottom: 1px solid var(--border-color);

        h1 {
            font-size: 1.5rem;
            font-weight: 700;
            color: var(--text-title);
        }

        .subtitle {
            font-size: 0.875rem;
            color: var(--text-muted);
            margin-top: 0.2rem;
        }

        .header-actions {
            display: flex;
            align-items: center;
            gap: 0.65rem;
            flex-wrap: wrap;
        }

        .secondary-btn {
            display: inline-flex;
            align-items: center;
            gap: 0.45rem;
            background: var(--bg-card);
            color: var(--color-accent);
            border: 1px solid var(--color-accent-border);
            padding: 0.55rem 1rem;
            border-radius: var(--radius-md);
            font-size: 0.85rem;
            font-weight: 600;
            cursor: pointer;
            box-shadow: var(--card-shadow);
            transition: all 0.15s ease;
            &:hover {
                background: var(--color-accent-soft);
                border-color: var(--color-accent);
            }
        }

        .primary-btn {
            display: inline-flex;
            align-items: center;
            gap: 0.45rem;
            background: var(--color-accent);
            color: #ffffff;
            border: 1px solid var(--color-accent);
            padding: 0.55rem 1.05rem;
            border-radius: var(--radius-md);
            font-size: 0.85rem;
            font-weight: 600;
            cursor: pointer;
            box-shadow: var(--card-shadow);
            transition: background-color 0.15s ease;
            &:hover {
                background: var(--color-accent-hover);
            }
        }
    }

    .budget-alert {
        display: flex;
        align-items: center;
        gap: 0.7rem;
        padding: 0.75rem 1rem;
        border-radius: var(--radius-md);
        margin-bottom: 1.25rem;
        font-size: 0.85rem;

        &.danger {
            background: var(--color-red-soft);
            border: 1px solid var(--color-red-border);
            color: var(--color-delete);
        }
        &.warning {
            background: var(--color-warning-soft);
            border: 1px solid var(--color-warning-border);
            color: var(--color-warning);
        }
    }

    .kpi-grid {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 1rem;
        margin-bottom: 1.25rem;

        @media (max-width: 1180px) {
            grid-template-columns: repeat(2, 1fr);
        }
        @media (max-width: 600px) {
            grid-template-columns: 1fr;
        }
    }

    .metric-card {
        background: var(--bg-card);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-lg);
        padding: 1.15rem 1.25rem;
        box-shadow: var(--card-shadow);
        display: flex;
        flex-direction: column;
        gap: 0.45rem;
        transition: box-shadow 0.15s ease, border-color 0.15s ease;

        &:hover {
            box-shadow: var(--card-shadow-hover);
        }

        .card-top {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 0.5rem;

            .card-title {
                font-size: 0.78rem;
                font-weight: 600;
                color: var(--text-muted);
                text-transform: uppercase;
                letter-spacing: 0.04em;
            }

            .card-icon {
                width: 30px;
                height: 30px;
                border-radius: var(--radius-sm);
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 0.8rem;

                &.blue {
                    background: var(--color-accent-soft);
                    color: var(--color-accent);
                }
                &.red {
                    background: var(--color-red-soft);
                    color: var(--color-delete);
                }
            }

            .savings-badge {
                font-size: 0.7rem;
                font-weight: 600;
                padding: 0.15rem 0.5rem;
                border-radius: 999px;

                &.pos {
                    background: var(--color-green-soft);
                    color: var(--color-green);
                }
                &.neg {
                    background: var(--color-red-soft);
                    color: var(--color-delete);
                }
            }
        }

        .card-value {
            font-size: 1.65rem;
            font-weight: 700;
            color: var(--text-title);
            letter-spacing: -0.025em;
            line-height: 1.2;

            .curr {
                font-size: 1.25rem;
                color: var(--text-muted);
                margin-right: 0.15rem;
                font-weight: 600;
            }

            &.positive {
                color: var(--color-green);
            }
            &.negative {
                color: var(--color-delete);
            }
        }

        .card-meta {
            font-size: 0.76rem;
            color: var(--text-muted);
        }

        &.budget-card {
            .edit-budget-btn {
                background: transparent;
                border: 1px solid var(--border-color);
                color: var(--color-accent);
                padding: 0.18rem 0.55rem;
                border-radius: var(--radius-sm);
                font-size: 0.72rem;
                font-weight: 600;
                cursor: pointer;

                &:hover {
                    background: var(--color-accent-soft);
                    border-color: var(--color-accent-border);
                }
            }

            .budget-form {
                display: flex;
                gap: 0.45rem;
                margin-top: 0.2rem;

                input {
                    flex: 1;
                    min-width: 0;
                    padding: 0.42rem 0.65rem;
                    border-radius: var(--radius-sm);
                    border: 1px solid var(--input-border);
                    background: var(--bg-input);
                    color: var(--input-text);
                    font-size: 0.85rem;
                    outline: none;
                    &:focus {
                        border-color: var(--color-accent);
                    }
                }

                button {
                    background: var(--color-accent);
                    color: #fff;
                    border: none;
                    padding: 0.42rem 0.8rem;
                    border-radius: var(--radius-sm);
                    font-size: 0.8rem;
                    font-weight: 600;
                    cursor: pointer;
                    &:hover {
                        background: var(--color-accent-hover);
                    }
                }
            }

            .progress-con {
                display: flex;
                flex-direction: column;
                gap: 0.3rem;

                .progress-bar-bg {
                    width: 100%;
                    height: 6px;
                    background: var(--border-subtle);
                    border-radius: 999px;
                    overflow: hidden;

                    .progress-bar-fill {
                        height: 100%;
                        border-radius: 999px;
                        transition: width 0.3s ease;
                        &.safe { background: var(--color-accent); }
                        &.warning { background: #d97706; }
                        &.danger { background: var(--color-delete); }
                    }
                }

                .progress-labels {
                    display: flex;
                    justify-content: space-between;
                    font-size: 0.72rem;
                    font-weight: 500;
                    color: var(--text-muted);
                }
            }
        }
    }

    .main-grid {
        display: grid;
        grid-template-columns: 1.55fr 1fr;
        gap: 1.25rem;
        align-items: start;

        @media (max-width: 1120px) {
            grid-template-columns: 1fr;
        }
    }

    .left-col {
        display: flex;
        flex-direction: column;
        gap: 1.25rem;

        .chart-wrapper {
            height: 360px;
        }

        .ranges-row {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 1rem;

            @media (max-width: 600px) {
                grid-template-columns: 1fr;
            }
        }

        .range-card {
            background: var(--bg-card);
            border: 1px solid var(--border-color);
            border-radius: var(--radius-lg);
            padding: 1.1rem 1.25rem;
            box-shadow: var(--card-shadow);

            .range-title {
                font-size: 0.85rem;
                font-weight: 600;
                color: var(--text-title);
                margin-bottom: 0.8rem;
            }

            .range-values {
                display: flex;
                align-items: center;
                justify-content: space-around;

                .divider {
                    width: 1px;
                    height: 32px;
                    background: var(--border-color);
                }

                .range-item {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    gap: 0.15rem;

                    .tag {
                        font-size: 0.7rem;
                        font-weight: 600;
                        color: var(--text-muted);
                        text-transform: uppercase;
                        letter-spacing: 0.04em;
                    }

                    .val {
                        font-size: 1.2rem;
                        font-weight: 700;
                        color: var(--text-title);

                        &.accent {
                            color: var(--color-accent);
                        }
                    }
                }
            }
        }
    }

    .right-col {
        display: flex;
        flex-direction: column;
        gap: 1.25rem;

        .breakdown-card {
            background: var(--bg-card);
            border: 1px solid var(--border-color);
            border-radius: var(--radius-lg);
            padding: 1.2rem 1.25rem;
            box-shadow: var(--card-shadow);

            .card-header-row {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 1rem;

                h3 {
                    font-size: 0.92rem;
                    font-weight: 600;
                    color: var(--text-title);
                }

                .subtle-badge {
                    font-size: 0.72rem;
                    font-weight: 600;
                    color: var(--color-accent);
                    background: var(--color-accent-soft);
                    padding: 0.15rem 0.5rem;
                    border-radius: 999px;
                }
            }

            .no-data {
                font-size: 0.84rem;
                color: var(--text-muted);
                text-align: center;
                padding: 1rem 0;
            }

            .cat-list {
                display: flex;
                flex-direction: column;
                gap: 0.85rem;
            }

            .cat-item {
                display: flex;
                flex-direction: column;
                gap: 0.35rem;

                .cat-meta {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;

                    .cat-name {
                        display: flex;
                        align-items: center;
                        gap: 0.5rem;

                        .color-dot {
                            width: 8px;
                            height: 8px;
                            border-radius: 50%;
                        }

                        .name-text {
                            font-size: 0.82rem;
                            font-weight: 500;
                            text-transform: capitalize;
                            color: var(--text-body);
                        }
                    }

                    .cat-amount {
                        font-size: 0.82rem;
                        font-weight: 600;
                        color: var(--text-title);

                        .pct {
                            color: var(--text-muted);
                            font-weight: 500;
                        }
                    }
                }

                .cat-progress-bg {
                    width: 100%;
                    height: 6px;
                    background: var(--border-subtle);
                    border-radius: 999px;
                    overflow: hidden;

                    .cat-progress-fill {
                        height: 100%;
                        border-radius: 999px;
                        transition: width 0.3s ease;
                    }
                }
            }
        }
    }
`;

export default Dashboard;
