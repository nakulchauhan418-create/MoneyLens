import React, { useState, useMemo } from 'react'
import styled from 'styled-components'
import { InnerLayout } from '../../styles/Layout'
import { useGlobalContext } from '../../context/globalContext'
import IncomeItem from '../IncomeItem/IncomeItem'

function Transactions() {
    const { incomes, expenses, deleteIncome, deleteExpense, currency, exportToCSV } = useGlobalContext()

    const [searchQuery, setSearchQuery] = useState('')
    const [typeFilter, setTypeFilter] = useState('all')
    const [categoryFilter, setCategoryFilter] = useState('all')
    const [sortBy, setSortBy] = useState('date-desc')

    const allTransactions = useMemo(() => {
        const inc = incomes.map(i => ({ ...i, type: 'income' }))
        const exp = expenses.map(e => ({ ...e, type: 'expense' }))
        return [...inc, ...exp]
    }, [incomes, expenses])

    const availableCategories = useMemo(() => {
        const set = new Set(allTransactions.map(t => t.category).filter(Boolean))
        return Array.from(set)
    }, [allTransactions])

    const filteredTransactions = useMemo(() => {
        return allTransactions
            .filter(item => {
                if (typeFilter !== 'all' && item.type !== typeFilter) return false
                if (categoryFilter !== 'all' && item.category !== categoryFilter) return false
                if (searchQuery.trim()) {
                    const q = searchQuery.toLowerCase()
                    const matchTitle = item.title ? item.title.toLowerCase().includes(q) : false
                    const matchDesc = item.description ? item.description.toLowerCase().includes(q) : false
                    if (!matchTitle && !matchDesc) return false
                }
                return true
            })
            .sort((a, b) => {
                const dateA = new Date(a.date || a.createdAt).getTime()
                const dateB = new Date(b.date || b.createdAt).getTime()
                const amtA = parseFloat(a.amount) || 0
                const amtB = parseFloat(b.amount) || 0

                switch (sortBy) {
                    case 'date-desc': return dateB - dateA
                    case 'date-asc': return dateA - dateB
                    case 'amount-desc': return amtB - amtA
                    case 'amount-asc': return amtA - amtB
                    default: return dateB - dateA
                }
            })
    }, [allTransactions, typeFilter, categoryFilter, searchQuery, sortBy])

    const totalFilteredAmount = filteredTransactions.reduce((acc, curr) => {
        return curr.type === 'income' ? acc + parseFloat(curr.amount) : acc - parseFloat(curr.amount)
    }, 0)

    return (
        <TransactionsStyled>
            <InnerLayout>
                <div className="header-con">
                    <div>
                        <h1>Transactions</h1>
                        <p className="subtitle">
                            {filteredTransactions.length} transaction{filteredTransactions.length === 1 ? '' : 's'}
                            {filteredTransactions.length > 0 && (
                                <> &middot; Net: <span className={`num ${totalFilteredAmount >= 0 ? 'green' : 'red'}`}>{currency}{totalFilteredAmount.toLocaleString()}</span></>
                            )}
                        </p>
                    </div>
                    <button className="export-btn" type="button" onClick={exportToCSV}>
                        <i className="fa-solid fa-file-arrow-down"></i> Export CSV
                    </button>
                </div>

                <div className="toolbar">
                    <div className="search-box">
                        <i className="fa-solid fa-magnifying-glass"></i>
                        <input
                            type="text"
                            placeholder="Search by title or description..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        {searchQuery && (
                            <button className="clear-btn" onClick={() => setSearchQuery('')} aria-label="Clear search">
                                <i className="fa-solid fa-xmark"></i>
                            </button>
                        )}
                    </div>

                    <div className="filters">
                        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                            <option value="all">All Types</option>
                            <option value="income">Incomes</option>
                            <option value="expense">Expenses</option>
                        </select>

                        <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
                            <option value="all">All Categories</option>
                            {availableCategories.map(cat => (
                                <option key={cat} value={cat}>
                                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                                </option>
                            ))}
                        </select>

                        <select value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                            <option value="date-desc">Newest First</option>
                            <option value="date-asc">Oldest First</option>
                            <option value="amount-desc">Highest Amount</option>
                            <option value="amount-asc">Lowest Amount</option>
                        </select>
                    </div>
                </div>

                <div className="transactions-list">
                    {filteredTransactions.length === 0 ? (
                        <div className="empty-state">
                            <i className="fa-solid fa-receipt"></i>
                            <h3>No transactions found</h3>
                            <p>Try adjusting your search query or filters.</p>
                        </div>
                    ) : (
                        filteredTransactions.map((item) => {
                            const { _id, title, amount, date, category, description, type } = item
                            return (
                                <IncomeItem
                                    key={_id}
                                    id={_id}
                                    title={title}
                                    description={description}
                                    amount={amount}
                                    date={date}
                                    type={type}
                                    category={category}
                                    indicatorColor={type === 'income' ? 'var(--color-accent)' : 'var(--color-delete)'}
                                    deleteItem={type === 'expense' ? deleteExpense : deleteIncome}
                                />
                            )
                        })
                    )}
                </div>
            </InnerLayout>
        </TransactionsStyled>
    )
}

const TransactionsStyled = styled.div`
    .num {
        font-variant-numeric: tabular-nums;
    }

    .header-con {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 1.5rem;
        padding-bottom: 1.25rem;
        border-bottom: 1px solid var(--border-color);
        flex-wrap: wrap;
        gap: 1rem;

        h1 {
            font-size: 1.5rem;
            color: var(--text-title);
            font-weight: 700;
        }
        .subtitle {
            font-size: 0.875rem;
            color: var(--text-muted);
            margin-top: 0.2rem;
            .green { color: var(--color-green); font-weight: 600; }
            .red { color: var(--color-delete); font-weight: 600; }
        }

        .export-btn {
            display: inline-flex;
            align-items: center;
            gap: 0.45rem;
            background: var(--color-accent);
            color: #fff;
            border: 1px solid var(--color-accent);
            padding: 0.55rem 1.05rem;
            border-radius: var(--radius-md);
            font-size: 0.85rem;
            font-weight: 600;
            cursor: pointer;
            box-shadow: var(--card-shadow);
            &:hover {
                background: var(--color-accent-hover);
            }
        }
    }

    .toolbar {
        display: flex;
        flex-wrap: wrap;
        gap: 0.75rem;
        margin-bottom: 1.25rem;
        background: var(--bg-card);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-lg);
        padding: 0.85rem;
        box-shadow: var(--card-shadow);

        .search-box {
            flex: 1;
            min-width: 220px;
            display: flex;
            align-items: center;
            gap: 0.55rem;
            background: var(--bg-input);
            border: 1px solid var(--input-border);
            border-radius: var(--radius-md);
            padding: 0.48rem 0.8rem;

            &:focus-within {
                border-color: var(--color-accent);
                box-shadow: 0 0 0 3px var(--color-accent-soft);
            }

            i { color: var(--text-muted); font-size: 0.82rem; }
            input {
                width: 100%;
                border: none;
                outline: none;
                font-size: 0.86rem;
                background: transparent;
                color: var(--input-text);
                &::placeholder { color: var(--text-muted); }
            }
            .clear-btn {
                background: transparent;
                border: none;
                cursor: pointer;
                color: var(--text-muted);
                &:hover { color: var(--text-title); }
            }
        }

        .filters {
            display: flex;
            gap: 0.6rem;
            flex-wrap: wrap;

            select {
                background: var(--bg-input);
                border: 1px solid var(--input-border);
                border-radius: var(--radius-md);
                padding: 0.48rem 0.8rem;
                font-size: 0.84rem;
                font-weight: 500;
                color: var(--input-text);
                outline: none;
                cursor: pointer;
                &:focus { border-color: var(--color-accent); }
            }
        }
    }

    .transactions-list {
        display: flex;
        flex-direction: column;
        gap: 0.6rem;

        .empty-state {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 3.5rem 2rem;
            background: var(--bg-card);
            border: 1px dashed var(--border-color);
            border-radius: var(--radius-lg);
            text-align: center;
            gap: 0.5rem;
            i { font-size: 2rem; color: var(--text-muted); opacity: 0.5; }
            h3 { color: var(--text-title); font-size: 1rem; font-weight: 600; }
            p { color: var(--text-muted); font-size: 0.84rem; }
        }
    }
`;

export default Transactions;
