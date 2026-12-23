import React, { useEffect } from 'react'
import styled from 'styled-components';
import { InnerLayout } from '../../styles/Layout';
import { useGlobalContext } from '../../context/globalContext';
import IncomeItem from '../IncomeItem/IncomeItem';
import ExpenseForm from './ExpenseForm';
import AIQuickAdd from '../AIQuickAdd/AIQuickAdd';

function Expenses() {
    const { expenses, getExpenses, deleteExpense, totalExpenses, currency } = useGlobalContext()

    useEffect(() => {
        getExpenses()
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    return (
        <ExpenseStyled>
            <InnerLayout>
                <div className="page-header">
                    <div>
                        <h1>Expenses</h1>
                        <p className="subtitle">Track purchases, recurring subscriptions, and operating costs</p>
                    </div>
                    <div className="total-banner">
                        <span className="label">Total Expenses</span>
                        <span className="value num">{currency}{totalExpenses().toLocaleString()}</span>
                        <span className="count-pill">{expenses.length} entries</span>
                    </div>
                </div>

                <AIQuickAdd defaultType="expense" compact />

                <div className="income-content">
                    <div className="form-container">
                        <ExpenseForm />
                    </div>
                    <div className="incomes-list">
                        {expenses.length === 0 ? (
                            <div className="empty-state">
                                <i className="fa-solid fa-receipt"></i>
                                <h3>No expense records yet</h3>
                                <p>Add your first expense manually or with AI Quick Entry above.</p>
                            </div>
                        ) : (
                            expenses.map((expense) => {
                                const { _id, title, amount, date, category, description } = expense;
                                return (
                                    <IncomeItem
                                        key={_id}
                                        id={_id}
                                        title={title}
                                        description={description}
                                        amount={amount}
                                        date={date}
                                        type={'expense'}
                                        category={category}
                                        deleteItem={deleteExpense}
                                    />
                                )
                            })
                        )}
                    </div>
                </div>
            </InnerLayout>
        </ExpenseStyled>
    )
}

const ExpenseStyled = styled.div`
    .num { font-variant-numeric: tabular-nums; }

    .page-header {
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
        }

        .total-banner {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            background: var(--bg-card);
            border: 1px solid var(--border-color);
            border-left: 3px solid var(--color-delete);
            box-shadow: var(--card-shadow);
            border-radius: var(--radius-lg);
            padding: 0.65rem 1.15rem;

            .label {
                font-size: 0.72rem;
                font-weight: 600;
                color: var(--text-muted);
                text-transform: uppercase;
                letter-spacing: 0.04em;
            }
            .value {
                font-size: 1.35rem;
                font-weight: 700;
                color: var(--color-delete);
            }
            .count-pill {
                font-size: 0.72rem;
                font-weight: 600;
                padding: 0.15rem 0.5rem;
                border-radius: 999px;
                background: var(--color-red-soft);
                color: var(--color-delete);
            }
        }
    }

    .income-content {
        display: grid;
        grid-template-columns: 340px 1fr;
        gap: 1.25rem;
        align-items: start;

        @media (max-width: 980px) {
            grid-template-columns: 1fr;
        }

        .incomes-list {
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

                i { font-size: 2rem; color: var(--color-accent); opacity: 0.5; }
                h3 { font-size: 1rem; font-weight: 600; color: var(--text-title); }
                p { font-size: 0.84rem; color: var(--text-muted); }
            }
        }
    }
`;

export default Expenses;
