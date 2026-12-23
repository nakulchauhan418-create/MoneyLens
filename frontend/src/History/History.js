import React from 'react'
import styled from 'styled-components'
import { useGlobalContext } from '../context/globalContext';

function History() {
    const { transactionHistory, currency } = useGlobalContext()
    const [...history] = transactionHistory()

    return (
        <HistoryStyled>
            <div className="history-header">
                <h3>Recent Activity</h3>
                <span className="count-tag">{history.length} latest</span>
            </div>

            {history.length === 0 ? (
                <div className="no-history">
                    <p>No recent transactions logged.</p>
                </div>
            ) : (
                <div className="history-list">
                    {history.map((item) => {
                        const { _id, title, amount, type, category } = item
                        const isExpense = type === 'expense'
                        return (
                            <div key={_id} className="history-item">
                                <div className="item-info">
                                    <span className={`indicator ${isExpense ? 'expense' : 'income'}`}>
                                        <i className={`fa-solid ${isExpense ? 'fa-arrow-down' : 'fa-arrow-up'}`}></i>
                                    </span>
                                    <div className="meta">
                                        <p className="title">{title}</p>
                                        <span className="cat">{category || 'general'}</span>
                                    </div>
                                </div>
                                <span className={`amount ${isExpense ? 'expense' : 'income'}`}>
                                    {isExpense ? '-' : '+'}{currency}{parseFloat(amount || 0).toLocaleString()}
                                </span>
                            </div>
                        )
                    })}
                </div>
            )}
        </HistoryStyled>
    )
}

const HistoryStyled = styled.div`
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg);
    padding: 1.2rem 1.25rem;
    box-shadow: var(--card-shadow);

    .history-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        margin-bottom: 0.9rem;

        h3 {
            font-size: 0.92rem;
            font-weight: 600;
            color: var(--text-title);
        }

        .count-tag {
            font-size: 0.72rem;
            font-weight: 600;
            color: var(--text-muted);
            background: var(--bg-card-inner);
            border: 1px solid var(--border-color);
            padding: 0.15rem 0.5rem;
            border-radius: 999px;
        }
    }

    .no-history {
        padding: 1.25rem;
        text-align: center;
        color: var(--text-muted);
        font-size: 0.84rem;
    }

    .history-list {
        display: flex;
        flex-direction: column;
    }

    .history-item {
        padding: 0.7rem 0;
        border-bottom: 1px solid var(--border-subtle);
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 0.75rem;

        &:last-child {
            border-bottom: none;
            padding-bottom: 0;
        }

        .item-info {
            display: flex;
            align-items: center;
            gap: 0.7rem;
            min-width: 0;

            .indicator {
                width: 30px;
                height: 30px;
                border-radius: var(--radius-sm);
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 0.72rem;
                flex-shrink: 0;

                &.income {
                    background: var(--color-accent-soft);
                    color: var(--color-accent);
                }
                &.expense {
                    background: var(--color-red-soft);
                    color: var(--color-delete);
                }
            }

            .meta {
                min-width: 0;

                .title {
                    font-weight: 500;
                    font-size: 0.86rem;
                    color: var(--text-title);
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .cat {
                    font-size: 0.72rem;
                    color: var(--text-muted);
                    text-transform: capitalize;
                }
            }
        }

        .amount {
            font-weight: 600;
            font-size: 0.86rem;
            font-variant-numeric: tabular-nums;
            white-space: nowrap;

            &.income {
                color: var(--color-green);
            }
            &.expense {
                color: var(--color-delete);
            }
        }
    }
`;

export default History;
