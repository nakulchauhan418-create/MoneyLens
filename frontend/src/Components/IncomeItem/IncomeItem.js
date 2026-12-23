import React from 'react'
import styled from 'styled-components'
import { bitcoin, book, bolt, calender, card, circle, clothing, comment, food, freelance, gasPump, house, medical, money, piggy, stocks, takeaway, trash, tv, users, wrench, yt } from '../../utils/icons';
import { dateFormat } from '../../utils/dateFormat';
import { useGlobalContext } from '../../context/globalContext';

function IncomeItem({
    id,
    title,
    amount,
    date,
    category,
    description,
    deleteItem,
    type
}) {
    const { currency } = useGlobalContext()

    const categoryIcon = () => {
        switch(category) {
            case 'salary': return money;
            case 'freelancing': return freelance;
            case 'investment': return stocks;
            case 'stocks': return users;
            case 'bitcoin': return bitcoin;
            case 'bank': return card;
            case 'youtube': return yt;
            case 'other': return piggy;
            default: return money;
        }
    }

    const expenseCatIcon = () => {
        switch (category) {
            case 'rent': return house;
            case 'fuel': return gasPump;
            case 'utilities': return bolt;
            case 'maintenance': return wrench;
            case 'education': return book;
            case 'groceries': return food;
            case 'health': return medical;
            case 'subscriptions': return tv;
            case 'takeaways': return takeaway;
            case 'clothing': return clothing;
            case 'travelling': return freelance;
            case 'other': return circle;
            default: return circle;
        }
    }

    const isExpense = type === 'expense';

    return (
        <IncomeItemStyled $isExpense={isExpense}>
            <div className="icon">
                {isExpense ? expenseCatIcon() : categoryIcon()}
            </div>
            <div className="content">
                <div className="top-row">
                    <div className="title-wrap">
                        <h5>{title}</h5>
                        <span className="category-pill">{category || 'general'}</span>
                    </div>
                    <div className="right-actions">
                        <span className="amount-text">
                            {isExpense ? '-' : '+'}{currency}{parseFloat(amount || 0).toLocaleString()}
                        </span>
                        <button
                            type="button"
                            className="delete-btn"
                            onClick={() => deleteItem(id)}
                            title="Delete transaction"
                            aria-label="Delete transaction"
                        >
                            {trash}
                        </button>
                    </div>
                </div>
                <div className="meta-row">
                    <span className="meta-tag">{calender} {dateFormat(date)}</span>
                    {description && <span className="meta-tag">{comment} {description}</span>}
                </div>
            </div>
        </IncomeItemStyled>
    )
}

const IncomeItemStyled = styled.div`
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    box-shadow: var(--card-shadow);
    border-radius: var(--radius-lg);
    padding: 0.9rem 1.1rem;
    display: flex;
    align-items: center;
    gap: 1rem;
    width: 100%;
    transition: border-color 0.15s ease, box-shadow 0.15s ease;

    &:hover {
        border-color: var(--color-accent-border);
        box-shadow: var(--card-shadow-hover);
    }

    .icon {
        width: 42px;
        height: 42px;
        border-radius: var(--radius-md);
        background: ${props => props.$isExpense ? 'var(--color-red-soft)' : 'var(--color-accent-soft)'};
        color: ${props => props.$isExpense ? 'var(--color-delete)' : 'var(--color-accent)'};
        border: 1px solid ${props => props.$isExpense ? 'var(--color-red-border)' : 'var(--color-accent-border)'};
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
        i {
            font-size: 1rem;
        }
    }

    .content {
        flex: 1;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 0.25rem;

        .top-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 0.75rem;
            flex-wrap: wrap;

            .title-wrap {
                display: flex;
                align-items: center;
                gap: 0.55rem;
                min-width: 0;

                h5 {
                    font-size: 0.92rem;
                    font-weight: 600;
                    color: var(--text-title);
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .category-pill {
                    font-size: 0.68rem;
                    font-weight: 600;
                    padding: 0.12rem 0.45rem;
                    border-radius: var(--radius-sm);
                    background: var(--bg-card-inner);
                    color: var(--text-muted);
                    border: 1px solid var(--border-color);
                    text-transform: capitalize;
                    white-space: nowrap;
                }
            }

            .right-actions {
                display: flex;
                align-items: center;
                gap: 0.75rem;

                .amount-text {
                    font-size: 0.95rem;
                    font-weight: 700;
                    font-variant-numeric: tabular-nums;
                    color: ${props => props.$isExpense ? 'var(--color-delete)' : 'var(--color-green)'};
                }

                .delete-btn {
                    width: 30px;
                    height: 30px;
                    border-radius: var(--radius-sm);
                    border: 1px solid transparent;
                    background: transparent;
                    color: var(--text-muted);
                    display: inline-flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                    font-size: 0.8rem;
                    transition: all 0.15s ease;

                    &:hover {
                        background: var(--color-red-soft);
                        border-color: var(--color-red-border);
                        color: var(--color-delete);
                    }
                }
            }
        }

        .meta-row {
            display: flex;
            align-items: center;
            gap: 1rem;
            flex-wrap: wrap;

            .meta-tag {
                display: inline-flex;
                align-items: center;
                gap: 0.35rem;
                color: var(--text-muted);
                font-size: 0.78rem;
                i {
                    font-size: 0.72rem;
                    opacity: 0.8;
                }
            }
        }
    }
`;

export default IncomeItem;
