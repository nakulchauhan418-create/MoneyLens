import React from 'react'
import ReactDOM from 'react-dom'
import styled, { keyframes } from 'styled-components'
import { useGlobalContext, CURRENCY_META } from '../../context/globalContext'

function CurrencyLockModal() {
    const { currencyWarning, closeCurrencyWarning } = useGlobalContext()

    if (!currencyWarning || !currencyWarning.visible) return null

    const current = CURRENCY_META[currencyWarning.currentCurrency] || {
        name: currencyWarning.currentCurrency,
        code: '',
        symbol: currencyWarning.currentCurrency,
        icon: 'fa-coins'
    }
    const requested = CURRENCY_META[currencyWarning.requestedCurrency] || {
        name: currencyWarning.requestedCurrency,
        code: '',
        symbol: currencyWarning.requestedCurrency,
        icon: 'fa-coins'
    }

    const totalCount = (currencyWarning.incomeCount || 0) + (currencyWarning.expenseCount || 0)
    const breakdownParts = []
    if (currencyWarning.expenseCount > 0) {
        breakdownParts.push(`${currencyWarning.expenseCount} expense${currencyWarning.expenseCount === 1 ? '' : 's'}`)
    }
    if (currencyWarning.incomeCount > 0) {
        breakdownParts.push(`${currencyWarning.incomeCount} income${currencyWarning.incomeCount === 1 ? '' : 's'}`)
    }
    const breakdownText = breakdownParts.join(' and ') || `${totalCount} transactions`

    return ReactDOM.createPortal(
        <Backdrop onClick={closeCurrencyWarning}>
            <Card onClick={(e) => e.stopPropagation()} role="alertdialog" aria-modal="true" aria-labelledby="curr-lock-title">
                <div className="modal-head">
                    <div className="warn-icon">
                        <i className="fa-solid fa-lock"></i>
                    </div>
                    <button type="button" className="close-btn" onClick={closeCurrencyWarning} aria-label="Close">
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <h2 id="curr-lock-title">Currency Conversion Blocked</h2>

                <p className="message">
                    Your transactions ({breakdownText}) are already added in{' '}
                    <strong>{current.name} ({current.symbol})</strong>.
                    Kindly continue adding and viewing entries in{' '}
                    <strong>{current.name} ({current.symbol})</strong> instead of switching to{' '}
                    <strong>{requested.name} ({requested.symbol})</strong>.
                </p>

                <div className="conversion-pill">
                    <div className="curr-box active">
                        <i className={`fa-solid ${current.icon}`}></i>
                        <span>{current.code} ({current.symbol})</span>
                        <small>Active</small>
                    </div>
                    <div className="arrow-blocked" title="Conversion blocked">
                        <i className="fa-solid fa-ban"></i>
                    </div>
                    <div className="curr-box blocked">
                        <i className={`fa-solid ${requested.icon}`}></i>
                        <span>{requested.code} ({requested.symbol})</span>
                        <small>Blocked</small>
                    </div>
                </div>

                <div className="info-note">
                    <i className="fa-solid fa-circle-info"></i>
                    <span>
                        Mixing currencies without exchange-rate conversion distorts totals and budgets.
                        To switch to {requested.code || requested.symbol}, first remove existing transactions.
                    </span>
                </div>

                <div className="actions">
                    <button type="button" className="keep-btn" onClick={closeCurrencyWarning}>
                        <i className="fa-solid fa-check"></i>
                        Continue in {current.name} ({current.symbol})
                    </button>
                </div>
            </Card>
        </Backdrop>,
        document.body
    )
}

const popIn = keyframes`
    from {
        transform: scale(0.96) translateY(8px);
        opacity: 0;
    }
    to {
        transform: scale(1) translateY(0);
        opacity: 1;
    }
`

const Backdrop = styled.div`
    position: fixed;
    inset: 0;
    background: rgba(15, 23, 42, 0.55);
    backdrop-filter: blur(4px);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
    z-index: 999999;
`

const Card = styled.div`
    width: 100%;
    max-width: 440px;
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-top: 3px solid var(--color-accent);
    border-radius: var(--radius-lg);
    padding: 1.5rem;
    box-shadow: 0 20px 45px rgba(15, 23, 42, 0.25);
    display: flex;
    flex-direction: column;
    gap: 0.95rem;
    animation: ${popIn} 0.18s ease-out;

    .modal-head {
        display: flex;
        justify-content: space-between;
        align-items: center;

        .warn-icon {
            width: 42px;
            height: 42px;
            border-radius: var(--radius-md);
            background: var(--color-accent-soft);
            color: var(--color-accent);
            border: 1px solid var(--color-accent-border);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.05rem;
        }

        .close-btn {
            background: transparent;
            border: none;
            color: var(--text-muted);
            font-size: 1rem;
            cursor: pointer;
            padding: 0.3rem 0.45rem;
            border-radius: 6px;
            &:hover {
                background: var(--bg-card-inner);
                color: var(--text-title);
            }
        }
    }

    h2 {
        font-size: 1.15rem;
        font-weight: 700;
        color: var(--text-title);
    }

    .message {
        font-size: 0.88rem;
        line-height: 1.55;
        color: var(--text-body);

        strong {
            color: var(--text-title);
            font-weight: 600;
        }
    }

    .conversion-pill {
        display: grid;
        grid-template-columns: 1fr auto 1fr;
        align-items: center;
        gap: 0.65rem;
        background: var(--bg-card-inner);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md);
        padding: 0.8rem;

        .curr-box {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 0.2rem;
            padding: 0.5rem;
            border-radius: var(--radius-sm);

            i {
                font-size: 1rem;
            }

            span {
                font-size: 0.82rem;
                font-weight: 700;
            }

            small {
                font-size: 0.68rem;
                font-weight: 600;
                text-transform: uppercase;
                letter-spacing: 0.04em;
            }

            &.active {
                background: var(--color-accent-soft);
                border: 1px solid var(--color-accent-border);
                color: var(--color-accent);
            }

            &.blocked {
                background: var(--color-red-soft);
                border: 1px solid var(--color-red-border);
                color: var(--color-delete);
                opacity: 0.9;
            }
        }

        .arrow-blocked {
            color: var(--color-delete);
            font-size: 1rem;
        }
    }

    .info-note {
        display: flex;
        align-items: flex-start;
        gap: 0.55rem;
        font-size: 0.78rem;
        line-height: 1.45;
        color: var(--text-muted);
        background: var(--bg-card-inner);
        border: 1px solid var(--border-subtle);
        border-radius: var(--radius-md);
        padding: 0.65rem 0.8rem;

        i {
            color: var(--color-accent);
            margin-top: 0.1rem;
        }
    }

    .actions {
        display: flex;
        justify-content: flex-end;
        padding-top: 0.25rem;

        .keep-btn {
            width: 100%;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 0.5rem;
            padding: 0.68rem 1.1rem;
            border-radius: var(--radius-md);
            border: none;
            background: var(--color-accent);
            color: #ffffff;
            font-size: 0.875rem;
            font-weight: 600;
            cursor: pointer;
            transition: background-color 0.15s ease;

            &:hover {
                background: var(--color-accent-hover);
            }
        }
    }
`

export default CurrencyLockModal
