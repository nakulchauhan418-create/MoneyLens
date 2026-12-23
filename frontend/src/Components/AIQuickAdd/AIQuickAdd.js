import React, { useState } from 'react'
import styled, { keyframes } from 'styled-components'
import { useGlobalContext } from '../../context/globalContext'

const EXPENSE_CATEGORIES = [
    { value: 'rent', label: 'Rent / Housing' },
    { value: 'fuel', label: 'Fuel & Transport' },
    { value: 'utilities', label: 'Utilities & Bills' },
    { value: 'maintenance', label: 'Vehicle & Maintenance' },
    { value: 'education', label: 'Education' },
    { value: 'groceries', label: 'Groceries' },
    { value: 'health', label: 'Health & Medical' },
    { value: 'subscriptions', label: 'Subscriptions' },
    { value: 'takeaways', label: 'Takeaways & Dining' },
    { value: 'clothing', label: 'Clothing & Shopping' },
    { value: 'travelling', label: 'Travelling & Transit' },
    { value: 'other', label: 'Other' },
]

const INCOME_CATEGORIES = [
    { value: 'salary', label: 'Salary' },
    { value: 'freelancing', label: 'Freelancing' },
    { value: 'investment', label: 'Investment' },
    { value: 'stocks', label: 'Stocks' },
    { value: 'bitcoin', label: 'Bitcoin / Crypto' },
    { value: 'bank', label: 'Bank Transfer' },
    { value: 'youtube', label: 'YouTube' },
    { value: 'other', label: 'Other' },
]

function AIQuickAdd({ defaultType = 'expense', compact = false, onSaved }) {
    const { currency, aiStatus, parseTransactionAI, addTransactionsBatch, showToast } = useGlobalContext()

    const [text, setText] = useState('')
    const [loading, setLoading] = useState(false)
    const [saving, setSaving] = useState(false)
    const [errorMsg, setErrorMsg] = useState('')
    const [extracted, setExtracted] = useState([])
    const [meta, setMeta] = useState(null)

    const examples = defaultType === 'income'
        ? [
            `Received ${currency}45000 salary today`,
            `Freelance website project ${currency}12000 yesterday`,
            `Stock dividend ${currency}2500 and bank cashback ${currency}350`,
        ]
        : [
            `Spent ${currency}450 on groceries yesterday and ${currency}120 on coffee today`,
            `Paid Netflix ${currency}649 monthly subscription`,
            `Uber ride to airport ${currency}850 and lunch ${currency}320`,
        ]

    const handleExtract = async (e) => {
        if (e) e.preventDefault()
        if (!text.trim()) {
            setErrorMsg('Please describe your transaction in plain English first.')
            return
        }

        setLoading(true)
        setErrorMsg('')
        try {
            const result = await parseTransactionAI(text.trim(), defaultType)
            const items = Array.isArray(result.transactions) ? result.transactions : []
            setExtracted(items.map((item, idx) => ({ ...item, _tempId: `${Date.now()}_${idx}` })))
            setMeta({
                source: result.source,
                model: result.model,
                notice: result.notice || '',
                summary: result.summary || ''
            })
            if (items.length === 0) {
                setErrorMsg(result.summary || 'Could not detect any transaction details. Try including an amount.')
            }
        } catch (err) {
            setErrorMsg(err.response?.data?.message || 'Unable to reach AI service. Make sure the backend server is running on port 5000.')
        } finally {
            setLoading(false)
        }
    }

    const handleUpdateItem = (tempId, field, value) => {
        setExtracted(prev => prev.map(item => {
            if (item._tempId !== tempId) return item
            const updated = { ...item, [field]: value }
            if (field === 'type') {
                const allowed = value === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
                if (!allowed.some(c => c.value === updated.category)) {
                    updated.category = 'other'
                }
            }
            return updated
        }))
    }

    const handleRemoveItem = (tempId) => {
        setExtracted(prev => prev.filter(item => item._tempId !== tempId))
    }

    const handleSaveAll = async () => {
        const valid = extracted.filter(item => item.title.trim() && parseFloat(item.amount) > 0)
        if (valid.length === 0) {
            setErrorMsg('Please make sure each item has a title and positive amount.')
            return
        }
        setSaving(true)
        try {
            await addTransactionsBatch(valid)
            setExtracted([])
            setMeta(null)
            setText('')
            setErrorMsg('')
            if (typeof onSaved === 'function') onSaved(valid)
        } catch {
            showToast('Some items could not be saved. Please try again.', 'danger')
        } finally {
            setSaving(false)
        }
    }

    const handleKeyDown = (e) => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || !e.shiftKey)) {
            e.preventDefault()
            handleExtract()
        }
    }

    const isLive = meta ? meta.source === 'gemini' : aiStatus.configured

    return (
        <QuickAddStyled $compact={compact}>
            <div className="ai-header">
                <div className="ai-title-wrap">
                    <div className="ai-icon-badge">
                        <i className="fa-solid fa-wand-magic-sparkles"></i>
                    </div>
                    <div>
                        <h3>AI Natural-Language Entry</h3>
                        <p>Type one or more transactions in plain English — Gemini extracts title, amount, category & date automatically.</p>
                    </div>
                </div>
                <span className={`mode-pill ${isLive ? 'live' : 'preview'}`}>
                    <span className="status-dot"></span>
                    {isLive ? 'Gemini AI Live' : 'Preview Mode'}
                </span>
            </div>

            <form className="prompt-row" onSubmit={handleExtract}>
                <textarea
                    rows={compact ? 2 : 2}
                    value={text}
                    onChange={(e) => { setText(e.target.value); setErrorMsg('') }}
                    onKeyDown={handleKeyDown}
                    placeholder={
                        defaultType === 'income'
                            ? `e.g. "Got ${currency}50000 salary today and ${currency}8500 from freelance client yesterday"`
                            : `e.g. "Spent ${currency}450 on groceries yesterday and ${currency}120 on coffee today"`
                    }
                />
                <button type="submit" className="extract-btn" disabled={loading}>
                    {loading ? (
                        <>
                            <span className="spinner"></span> Extracting...
                        </>
                    ) : (
                        <>
                            <i className="fa-solid fa-wand-magic-sparkles"></i> Extract Details
                        </>
                    )}
                </button>
            </form>

            <div className="examples-row">
                <span className="ex-label">Try:</span>
                {examples.map((ex, i) => (
                    <button
                        key={i}
                        type="button"
                        className="example-chip"
                        onClick={() => { setText(ex); setErrorMsg('') }}
                    >
                        {ex}
                    </button>
                ))}
            </div>

            {errorMsg && (
                <div className="ai-alert error-box">
                    <i className="fa-solid fa-circle-exclamation"></i>
                    <span>{errorMsg}</span>
                </div>
            )}

            {meta?.notice && (
                <div className="ai-alert notice-box">
                    <i className="fa-solid fa-circle-info"></i>
                    <span>{meta.notice}</span>
                </div>
            )}

            {extracted.length > 0 && (
                <div className="preview-section">
                    <div className="preview-top">
                        <div className="preview-heading">
                            <i className="fa-solid fa-circle-check"></i>
                            <span>{meta?.summary || `Extracted ${extracted.length} transaction(s)`} — Review & confirm:</span>
                        </div>
                        <div className="preview-actions">
                            <button
                                type="button"
                                className="clear-preview-btn"
                                onClick={() => { setExtracted([]); setMeta(null) }}
                            >
                                Discard
                            </button>
                            <button
                                type="button"
                                className="save-all-btn"
                                onClick={handleSaveAll}
                                disabled={saving}
                            >
                                {saving ? 'Saving...' : `Save All (${extracted.length})`}
                            </button>
                        </div>
                    </div>

                    <div className="preview-grid">
                        {extracted.map((item) => {
                            const cats = item.type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES
                            const confPct = Math.round((item.confidence || 0.85) * 100)
                            return (
                                <PreviewCard key={item._tempId} $isIncome={item.type === 'income'}>
                                    <div className="card-head">
                                        <div className="type-toggle">
                                            <button
                                                type="button"
                                                className={item.type === 'expense' ? 'active expense' : ''}
                                                onClick={() => handleUpdateItem(item._tempId, 'type', 'expense')}
                                            >
                                                Expense
                                            </button>
                                            <button
                                                type="button"
                                                className={item.type === 'income' ? 'active income' : ''}
                                                onClick={() => handleUpdateItem(item._tempId, 'type', 'income')}
                                            >
                                                Income
                                            </button>
                                        </div>
                                        <div className="right-meta">
                                            <span className="conf-badge">{confPct}% match</span>
                                            <button
                                                type="button"
                                                className="remove-item-btn"
                                                onClick={() => handleRemoveItem(item._tempId)}
                                                title="Remove this item"
                                            >
                                                <i className="fa-solid fa-xmark"></i>
                                            </button>
                                        </div>
                                    </div>

                                    <div className="fields-grid">
                                        <div className="field span-2">
                                            <label>Title</label>
                                            <input
                                                type="text"
                                                value={item.title}
                                                onChange={(e) => handleUpdateItem(item._tempId, 'title', e.target.value)}
                                            />
                                        </div>
                                        <div className="field">
                                            <label>Amount ({currency})</label>
                                            <input
                                                type="number"
                                                min="0.01"
                                                step="any"
                                                value={item.amount}
                                                onChange={(e) => handleUpdateItem(item._tempId, 'amount', e.target.value)}
                                            />
                                        </div>
                                        <div className="field">
                                            <label>Date</label>
                                            <input
                                                type="date"
                                                value={item.date}
                                                onChange={(e) => handleUpdateItem(item._tempId, 'date', e.target.value)}
                                            />
                                        </div>
                                        <div className="field">
                                            <label>Category</label>
                                            <select
                                                value={item.category}
                                                onChange={(e) => handleUpdateItem(item._tempId, 'category', e.target.value)}
                                            >
                                                {cats.map(c => (
                                                    <option key={c.value} value={c.value}>{c.label}</option>
                                                ))}
                                            </select>
                                        </div>
                                        <div className="field">
                                            <label>Description</label>
                                            <input
                                                type="text"
                                                value={item.description}
                                                onChange={(e) => handleUpdateItem(item._tempId, 'description', e.target.value)}
                                            />
                                        </div>
                                    </div>
                                </PreviewCard>
                            )
                        })}
                    </div>
                </div>
            )}
        </QuickAddStyled>
    )
}

const spin = keyframes`
    to { transform: rotate(360deg); }
`

const QuickAddStyled = styled.section`
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-top: 3px solid var(--color-accent);
    border-radius: var(--radius-lg);
    padding: ${props => props.$compact ? '1.15rem 1.25rem' : '1.35rem 1.5rem'};
    box-shadow: var(--card-shadow);
    margin-bottom: 1.25rem;
    display: flex;
    flex-direction: column;
    gap: 0.85rem;

    .ai-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        gap: 1rem;
        flex-wrap: wrap;

        .ai-title-wrap {
            display: flex;
            align-items: center;
            gap: 0.75rem;

            .ai-icon-badge {
                width: 36px;
                height: 36px;
                border-radius: var(--radius-md);
                background: var(--color-accent-soft);
                color: var(--color-accent);
                border: 1px solid var(--color-accent-border);
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 0.95rem;
                flex-shrink: 0;
            }

            h3 {
                font-size: 0.95rem;
                font-weight: 600;
                color: var(--text-title);
            }

            p {
                font-size: 0.78rem;
                color: var(--text-muted);
                margin-top: 0.1rem;
            }
        }

        .mode-pill {
            display: inline-flex;
            align-items: center;
            gap: 0.4rem;
            padding: 0.22rem 0.65rem;
            border-radius: 999px;
            font-size: 0.72rem;
            font-weight: 600;

            .status-dot {
                width: 6px;
                height: 6px;
                border-radius: 50%;
            }

            &.live {
                background: var(--color-green-soft);
                color: var(--color-green);
                border: 1px solid var(--color-green-border);
                .status-dot { background: var(--color-green); }
            }

            &.preview {
                background: var(--color-warning-soft);
                color: var(--color-warning);
                border: 1px solid var(--color-warning-border);
                .status-dot { background: var(--color-warning); }
            }
        }
    }

    .prompt-row {
        display: flex;
        gap: 0.75rem;
        align-items: stretch;

        @media (max-width: 768px) {
            flex-direction: column;
        }

        textarea {
            flex: 1;
            resize: vertical;
            min-height: 52px;
            padding: 0.65rem 0.85rem;
            border-radius: var(--radius-md);
            border: 1px solid var(--input-border);
            background: var(--bg-input);
            color: var(--input-text);
            font-size: 0.875rem;
            line-height: 1.45;
            outline: none;

            &::placeholder { color: var(--text-muted); }

            &:focus {
                border-color: var(--color-accent);
                box-shadow: 0 0 0 3px var(--color-accent-soft);
            }
        }

        .extract-btn {
            background: var(--color-accent);
            color: #fff;
            border: none;
            border-radius: var(--radius-md);
            padding: 0.65rem 1.2rem;
            font-size: 0.86rem;
            font-weight: 600;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 0.45rem;
            white-space: nowrap;
            transition: background-color 0.15s ease;

            &:hover:not(:disabled) {
                background: var(--color-accent-hover);
            }

            &:disabled {
                opacity: 0.7;
                cursor: not-allowed;
            }

            .spinner {
                width: 14px;
                height: 14px;
                border: 2px solid rgba(255, 255, 255, 0.35);
                border-top-color: #fff;
                border-radius: 50%;
                animation: ${spin} 0.7s linear infinite;
            }
        }
    }

    .examples-row {
        display: flex;
        align-items: center;
        gap: 0.45rem;
        flex-wrap: wrap;

        .ex-label {
            font-size: 0.72rem;
            font-weight: 600;
            color: var(--text-muted);
            text-transform: uppercase;
            letter-spacing: 0.04em;
        }

        .example-chip {
            background: var(--bg-card-inner);
            border: 1px solid var(--border-color);
            color: var(--text-body);
            padding: 0.22rem 0.6rem;
            border-radius: var(--radius-sm);
            font-size: 0.75rem;
            font-weight: 500;
            cursor: pointer;
            transition: all 0.15s ease;

            &:hover {
                border-color: var(--color-accent);
                color: var(--color-accent);
                background: var(--color-accent-soft);
            }
        }
    }

    .ai-alert {
        display: flex;
        align-items: center;
        gap: 0.55rem;
        padding: 0.6rem 0.85rem;
        border-radius: var(--radius-md);
        font-size: 0.82rem;
        font-weight: 500;

        &.error-box {
            background: var(--color-red-soft);
            border: 1px solid var(--color-red-border);
            color: var(--color-delete);
        }

        &.notice-box {
            background: var(--color-warning-soft);
            border: 1px solid var(--color-warning-border);
            color: var(--color-warning);
        }
    }

    .preview-section {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
        padding-top: 0.75rem;
        border-top: 1px solid var(--border-color);

        .preview-top {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 0.75rem;
            flex-wrap: wrap;

            .preview-heading {
                display: flex;
                align-items: center;
                gap: 0.45rem;
                font-size: 0.84rem;
                font-weight: 600;
                color: var(--color-accent);
            }

            .preview-actions {
                display: flex;
                gap: 0.5rem;

                .clear-preview-btn {
                    background: var(--bg-card);
                    border: 1px solid var(--border-color);
                    color: var(--text-body);
                    padding: 0.4rem 0.85rem;
                    border-radius: var(--radius-md);
                    font-size: 0.8rem;
                    font-weight: 600;
                    cursor: pointer;

                    &:hover {
                        color: var(--color-delete);
                        border-color: var(--color-red-border);
                    }
                }

                .save-all-btn {
                    background: var(--color-accent);
                    color: #fff;
                    border: none;
                    padding: 0.4rem 1rem;
                    border-radius: var(--radius-md);
                    font-size: 0.8rem;
                    font-weight: 600;
                    cursor: pointer;

                    &:hover:not(:disabled) {
                        background: var(--color-accent-hover);
                    }
                }
            }
        }

        .preview-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
            gap: 0.75rem;
        }
    }
`

const PreviewCard = styled.div`
    background: var(--bg-card-inner);
    border: 1px solid var(--border-color);
    border-left: 3px solid ${props => props.$isIncome ? 'var(--color-accent)' : 'var(--color-delete)'};
    border-radius: var(--radius-md);
    padding: 0.85rem;
    display: flex;
    flex-direction: column;
    gap: 0.65rem;

    .card-head {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 0.5rem;

        .type-toggle {
            display: flex;
            background: var(--bg-card);
            border: 1px solid var(--border-color);
            border-radius: var(--radius-sm);
            padding: 0.12rem;

            button {
                border: none;
                background: transparent;
                color: var(--text-muted);
                font-size: 0.72rem;
                font-weight: 600;
                padding: 0.2rem 0.55rem;
                border-radius: 4px;
                cursor: pointer;

                &.active.expense {
                    background: var(--color-delete);
                    color: #fff;
                }

                &.active.income {
                    background: var(--color-accent);
                    color: #fff;
                }
            }
        }

        .right-meta {
            display: flex;
            align-items: center;
            gap: 0.45rem;

            .conf-badge {
                font-size: 0.7rem;
                font-weight: 600;
                padding: 0.15rem 0.45rem;
                border-radius: var(--radius-sm);
                background: var(--color-accent-soft);
                color: var(--color-accent);
            }

            .remove-item-btn {
                border: none;
                background: transparent;
                color: var(--text-muted);
                width: 24px;
                height: 24px;
                border-radius: 4px;
                cursor: pointer;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 0.78rem;

                &:hover {
                    background: var(--color-red-soft);
                    color: var(--color-delete);
                }
            }
        }
    }

    .fields-grid {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 0.5rem;

        .field {
            display: flex;
            flex-direction: column;
            gap: 0.18rem;

            &.span-2 { grid-column: span 2; }

            label {
                font-size: 0.68rem;
                font-weight: 600;
                text-transform: uppercase;
                letter-spacing: 0.03em;
                color: var(--text-muted);
            }

            input, select {
                padding: 0.42rem 0.6rem;
                border-radius: var(--radius-sm);
                border: 1px solid var(--input-border);
                background: var(--bg-card);
                color: var(--input-text);
                font-size: 0.82rem;
                outline: none;
                width: 100%;

                &:focus { border-color: var(--color-accent); }
            }
        }
    }
`

export default AIQuickAdd
