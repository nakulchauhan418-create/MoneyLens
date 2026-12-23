import React, { useState, useEffect, useMemo } from 'react'
import styled, { keyframes } from 'styled-components'
import { InnerLayout } from '../../styles/Layout'
import { useGlobalContext } from '../../context/globalContext'
import AIQuickAdd from '../AIQuickAdd/AIQuickAdd'

const getCacheKey = (email, month) => `expense_tracker_ai_insights_${(email || 'guest').toLowerCase()}_${month}`

const formatMonthLabel = (monthStr) => {
    if (!/^\d{4}-\d{2}$/.test(monthStr || '')) return monthStr
    const [y, m] = monthStr.split('-').map(Number)
    return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
}

const getMonthFromItem = (item) => {
    const raw = item.date || item.createdAt
    if (!raw) return ''
    const d = new Date(raw)
    if (isNaN(d.getTime())) return ''
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

const shiftMonth = (monthStr, delta) => {
    const [y, m] = monthStr.split('-').map(Number)
    const d = new Date(y, m - 1 + delta, 1)
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

const getCurrentMonthStr = () => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

function AIInsights() {
    const {
        user,
        incomes,
        expenses,
        currency,
        aiStatus,
        refreshAIStatus,
        generateAIInsights,
        showToast
    } = useGlobalContext()

    // Default to the latest month that actually has transactions, otherwise current month
    const latestActiveMonth = useMemo(() => {
        const months = [...incomes, ...expenses]
            .map(getMonthFromItem)
            .filter(Boolean)
            .sort()
        return months.length > 0 ? months[months.length - 1] : getCurrentMonthStr()
    }, [incomes, expenses])

    const [selectedMonth, setSelectedMonth] = useState(latestActiveMonth)
    const [report, setReport] = useState(null)
    const [loading, setLoading] = useState(false)
    const [errorMsg, setErrorMsg] = useState('')

    useEffect(() => {
        refreshAIStatus()
    }, []) // eslint-disable-line react-hooks/exhaustive-deps

    // Load cached report when month or user changes
    useEffect(() => {
        try {
            const cached = localStorage.getItem(getCacheKey(user?.email, selectedMonth))
            setReport(cached ? JSON.parse(cached) : null)
        } catch {
            setReport(null)
        }
        setErrorMsg('')
    }, [selectedMonth, user?.email])

    const monthTxCount = useMemo(() => {
        return [...incomes, ...expenses].filter(i => getMonthFromItem(i) === selectedMonth).length
    }, [incomes, expenses, selectedMonth])

    const handleGenerate = async () => {
        setLoading(true)
        setErrorMsg('')
        try {
            const data = await generateAIInsights(selectedMonth)
            setReport(data)
            try {
                localStorage.setItem(getCacheKey(user?.email, selectedMonth), JSON.stringify(data))
            } catch {
                // Ignore storage quota errors
            }
            showToast(
                data.source === 'gemini'
                    ? `Gemini AI analyzed ${formatMonthLabel(selectedMonth)}!`
                    : `Generated preview insights for ${formatMonthLabel(selectedMonth)}`,
                data.source === 'gemini' ? 'success' : 'info'
            )
        } catch (err) {
            setErrorMsg(err.response?.data?.message || 'Unable to generate insights. Make sure the backend server is running on port 5000.')
        } finally {
            setLoading(false)
        }
    }

    const totalPotentialSavings = useMemo(() => {
        if (!report?.insights?.recommendations) return 0
        return report.insights.recommendations.reduce((sum, r) => sum + (Number(r.estimatedMonthlySavings) || 0), 0)
    }, [report])

    const score = report?.insights?.healthScore || 0
    const radius = 52
    const circumference = 2 * Math.PI * radius
    const strokeOffset = circumference - (Math.max(0, Math.min(100, score)) / 100) * circumference
    const scoreColor = score >= 80 ? '#059669' : score >= 65 ? '#1d4ed8' : score >= 45 ? '#d97706' : '#dc2626'
    const isLive = report ? report.source === 'gemini' : aiStatus.configured

    return (
        <InsightsStyled>
            <InnerLayout>
                <div className="page-header">
                    <div>
                        <h1>
                            <span className="header-sparkle"><i className="fa-solid fa-brain"></i></span>
                            AI Financial Assistant
                        </h1>
                        <p className="subtitle">Natural-language entry, monthly spending insights & personalized Gemini recommendations</p>
                    </div>

                    <div className="header-right">
                        <span className={`status-badge ${isLive ? 'live' : 'preview'}`}>
                            <span className="dot"></span>
                            {isLive ? `Gemini Active (${report?.model || aiStatus.model})` : 'Preview Mode (No API Key)'}
                        </span>
                    </div>
                </div>

                {/* Feature 1: Natural Language Quick Add */}
                <AIQuickAdd defaultType="expense" />

                {/* Feature 2: Monthly AI Spending Insights */}
                <div className="insights-toolbar">
                    <div className="toolbar-left">
                        <div className="month-stepper">
                            <button type="button" onClick={() => setSelectedMonth(shiftMonth(selectedMonth, -1))} title="Previous Month">
                                <i className="fa-solid fa-chevron-left"></i>
                            </button>
                            <input
                                type="month"
                                value={selectedMonth}
                                onChange={(e) => e.target.value && setSelectedMonth(e.target.value)}
                            />
                            <button type="button" onClick={() => setSelectedMonth(shiftMonth(selectedMonth, 1))} title="Next Month">
                                <i className="fa-solid fa-chevron-right"></i>
                            </button>
                        </div>
                        <span className="tx-count-pill">
                            {monthTxCount} transaction{monthTxCount === 1 ? '' : 's'} in {formatMonthLabel(selectedMonth)}
                        </span>
                    </div>

                    <button
                        type="button"
                        className="generate-btn"
                        onClick={handleGenerate}
                        disabled={loading}
                    >
                        {loading ? (
                            <>
                                <span className="spinner"></span> Analyzing {formatMonthLabel(selectedMonth)}...
                            </>
                        ) : (
                            <>
                                <i className="fa-solid fa-wand-magic-sparkles"></i>
                                {report ? 'Refresh AI Insights' : 'Generate Monthly Insights'}
                            </>
                        )}
                    </button>
                </div>

                {errorMsg && (
                    <div className="alert-banner error">
                        <i className="fa-solid fa-circle-exclamation"></i>
                        <span>{errorMsg}</span>
                    </div>
                )}

                {report?.notice && (
                    <div className="alert-banner info">
                        <i className="fa-solid fa-key"></i>
                        <span>
                            {report.notice} Set <code>GEMINI_API_KEY</code> in <code>backend/.env</code> and restart the backend server.
                        </span>
                    </div>
                )}

                {!report && !loading && (
                    <div className="empty-insights">
                        <div className="empty-icon">
                            <i className="fa-solid fa-wand-magic-sparkles"></i>
                        </div>
                        <h3>Ready to Analyze {formatMonthLabel(selectedMonth)}</h3>
                        <p>
                            Click <strong>Generate Monthly Insights</strong> to get a Financial Health Score, spending anomalies,
                            budget strategy, and personalized money-saving recommendations tailored to your actual transactions.
                        </p>
                        {latestActiveMonth !== selectedMonth && (
                            <button
                                type="button"
                                className="jump-btn"
                                onClick={() => setSelectedMonth(latestActiveMonth)}
                            >
                                Jump to latest active month ({formatMonthLabel(latestActiveMonth)})
                            </button>
                        )}
                    </div>
                )}

                {loading && (
                    <div className="loading-skeleton">
                        <div className="sk-card sk-hero"></div>
                        <div className="sk-grid">
                            <div className="sk-card"></div>
                            <div className="sk-card"></div>
                            <div className="sk-card"></div>
                        </div>
                    </div>
                )}

                {report && !loading && (
                    <div className="report-body">
                        {/* Executive Health Score Hero */}
                        <div className="hero-card">
                            <div className="gauge-wrap">
                                <svg width="132" height="132" viewBox="0 0 132 132">
                                    <circle
                                        cx="66"
                                        cy="66"
                                        r={radius}
                                        fill="none"
                                        stroke="var(--border-color)"
                                        strokeWidth="11"
                                    />
                                    <circle
                                        cx="66"
                                        cy="66"
                                        r={radius}
                                        fill="none"
                                        stroke={scoreColor}
                                        strokeWidth="11"
                                        strokeLinecap="round"
                                        strokeDasharray={circumference}
                                        strokeDashoffset={strokeOffset}
                                        transform="rotate(-90 66 66)"
                                        style={{ transition: 'stroke-dashoffset 0.8s ease' }}
                                    />
                                </svg>
                                <div className="gauge-center">
                                    <span className="score-num" style={{ color: scoreColor }}>{score}</span>
                                    <span className="score-sub">/ 100</span>
                                </div>
                            </div>

                            <div className="hero-content">
                                <div className="hero-badges">
                                    <span className="health-pill" style={{ background: `${scoreColor}1f`, color: scoreColor, borderColor: `${scoreColor}55` }}>
                                        {report.insights.healthLabel}
                                    </span>
                                    <span className="month-pill">{formatMonthLabel(report.month)}</span>
                                </div>
                                <h2>{report.insights.headline}</h2>
                                <p className="hero-summary">{report.insights.summary}</p>

                                <div className="kpi-strip">
                                    <div className="kpi">
                                        <span className="k-label">Income</span>
                                        <span className="k-val green">{currency}{(report.stats?.totalIncome || 0).toLocaleString()}</span>
                                    </div>
                                    <div className="kpi">
                                        <span className="k-label">Expense</span>
                                        <span className="k-val red">{currency}{(report.stats?.totalExpense || 0).toLocaleString()}</span>
                                    </div>
                                    <div className="kpi">
                                        <span className="k-label">Savings Rate</span>
                                        <span className="k-val accent">{report.stats?.savingsRate ?? 0}%</span>
                                    </div>
                                    <div className="kpi">
                                        <span className="k-label">Budget Used</span>
                                        <span className="k-val">
                                            {report.stats?.budgetUtilization !== null && report.stats?.budgetUtilization !== undefined
                                                ? `${report.stats.budgetUtilization}%`
                                                : 'Not set'}
                                        </span>
                                    </div>
                                    {report.stats?.monthOverMonthChangePct !== null && report.stats?.monthOverMonthChangePct !== undefined && (
                                        <div className="kpi">
                                            <span className="k-label">vs Prev Month</span>
                                            <span className={`k-val ${report.stats.monthOverMonthChangePct > 0 ? 'red' : 'green'}`}>
                                                {report.stats.monthOverMonthChangePct > 0 ? '+' : ''}{report.stats.monthOverMonthChangePct}%
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Spending Highlights */}
                        {report.insights.spendingHighlights?.length > 0 && (
                            <section className="report-section">
                                <h3 className="sec-title">
                                    <i className="fa-solid fa-chart-pie"></i> Key Spending Highlights
                                </h3>
                                <div className="highlights-grid">
                                    {report.insights.spendingHighlights.map((h, i) => (
                                        <HighlightCard key={i} $severity={h.severity}>
                                            <div className="hl-icon">
                                                {h.severity === 'positive' && <i className="fa-solid fa-circle-check"></i>}
                                                {h.severity === 'warning' && <i className="fa-solid fa-triangle-exclamation"></i>}
                                                {h.severity === 'danger' && <i className="fa-solid fa-fire"></i>}
                                                {(!h.severity || h.severity === 'info') && <i className="fa-solid fa-lightbulb"></i>}
                                            </div>
                                            <div>
                                                <h4>{h.title}</h4>
                                                <p>{h.detail}</p>
                                            </div>
                                        </HighlightCard>
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* Personalized Recommendations */}
                        {report.insights.recommendations?.length > 0 && (
                            <section className="report-section">
                                <div className="sec-head-row">
                                    <h3 className="sec-title">
                                        <i className="fa-solid fa-bullseye"></i> Personalized Recommendations
                                    </h3>
                                    {totalPotentialSavings > 0 && (
                                        <span className="savings-total-pill">
                                            <i className="fa-solid fa-piggy-bank"></i> Potential savings: ~{currency}{totalPotentialSavings.toLocaleString()}/month
                                        </span>
                                    )}
                                </div>

                                <div className="recs-grid">
                                    {report.insights.recommendations.map((rec, i) => (
                                        <RecCard key={i} $priority={rec.priority}>
                                            <div className="rec-top">
                                                <div className="rec-tags">
                                                    <span className={`prio-badge ${rec.priority}`}>
                                                        {rec.priority.toUpperCase()} PRIORITY
                                                    </span>
                                                    <span className="cat-badge">{rec.category}</span>
                                                </div>
                                                {rec.estimatedMonthlySavings > 0 && (
                                                    <span className="save-badge">
                                                        Save ~{currency}{Number(rec.estimatedMonthlySavings).toLocaleString()}/mo
                                                    </span>
                                                )}
                                            </div>
                                            <h4>{rec.title}</h4>
                                            <p>{rec.action}</p>
                                        </RecCard>
                                    ))}
                                </div>
                            </section>
                        )}

                        {/* Budget Strategy & Next Month Tip */}
                        <div className="advice-row">
                            <div className="advice-card budget">
                                <div className="adv-head">
                                    <i className="fa-solid fa-shield-halved"></i>
                                    <h4>Budget Strategy</h4>
                                </div>
                                <p>{report.insights.budgetAdvice}</p>
                            </div>
                            <div className="advice-card tip">
                                <div className="adv-head">
                                    <i className="fa-solid fa-rocket"></i>
                                    <h4>Next Month Pro Tip</h4>
                                </div>
                                <p>{report.insights.nextMonthTip}</p>
                            </div>
                        </div>
                    </div>
                )}
            </InnerLayout>
        </InsightsStyled>
    )
}

const spin = keyframes`
    to { transform: rotate(360deg); }
`

const shimmer = keyframes`
    0% { background-position: -400px 0; }
    100% { background-position: 400px 0; }
`

const InsightsStyled = styled.div`
    .page-header {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 1rem;
        margin-bottom: 1.5rem;
        padding-bottom: 1.25rem;
        border-bottom: 1px solid var(--border-color);

        h1 {
            display: flex;
            align-items: center;
            gap: 0.65rem;
            font-size: 1.5rem;
            font-weight: 700;
            color: var(--text-title);

            .header-sparkle {
                width: 34px;
                height: 34px;
                border-radius: var(--radius-md);
                background: var(--color-accent);
                color: #fff;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 0.95rem;
            }
        }

        .subtitle {
            font-size: 0.875rem;
            color: var(--text-muted);
            margin-top: 0.25rem;
        }

        .status-badge {
            display: inline-flex;
            align-items: center;
            gap: 0.45rem;
            padding: 0.3rem 0.75rem;
            border-radius: 999px;
            font-size: 0.75rem;
            font-weight: 600;

            .dot {
                width: 7px;
                height: 7px;
                border-radius: 50%;
            }

            &.live {
                background: var(--color-green-soft);
                color: var(--color-green);
                border: 1px solid var(--color-green-border);
                .dot { background: var(--color-green); }
            }

            &.preview {
                background: var(--color-warning-soft);
                color: var(--color-warning);
                border: 1px solid var(--color-warning-border);
                .dot { background: var(--color-warning); }
            }
        }
    }

    .insights-toolbar {
        display: flex;
        justify-content: space-between;
        align-items: center;
        flex-wrap: wrap;
        gap: 0.9rem;
        background: var(--bg-card);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-lg);
        padding: 0.85rem 1.15rem;
        box-shadow: var(--card-shadow);
        margin-bottom: 1.25rem;

        .toolbar-left {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            flex-wrap: wrap;

            .month-stepper {
                display: inline-flex;
                align-items: center;
                background: var(--bg-input);
                border: 1px solid var(--input-border);
                border-radius: var(--radius-md);
                padding: 0.18rem;
                gap: 0.25rem;

                button {
                    border: none;
                    background: transparent;
                    color: var(--text-muted);
                    width: 28px;
                    height: 28px;
                    border-radius: 6px;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 0.75rem;
                    &:hover {
                        background: var(--color-accent-soft);
                        color: var(--color-accent);
                    }
                }

                input[type='month'] {
                    border: none;
                    background: transparent;
                    color: var(--input-text);
                    font-size: 0.84rem;
                    font-weight: 600;
                    padding: 0.18rem 0.45rem;
                    outline: none;
                    cursor: pointer;
                }
            }

            .tx-count-pill {
                font-size: 0.78rem;
                font-weight: 500;
                color: var(--text-muted);
                background: var(--bg-card-inner);
                border: 1px solid var(--border-color);
                padding: 0.28rem 0.65rem;
                border-radius: var(--radius-sm);
            }
        }

        .generate-btn {
            background: var(--color-accent);
            color: #fff;
            border: none;
            padding: 0.58rem 1.15rem;
            border-radius: var(--radius-md);
            font-size: 0.85rem;
            font-weight: 600;
            cursor: pointer;
            display: inline-flex;
            align-items: center;
            gap: 0.45rem;
            transition: background-color 0.15s ease;

            &:hover:not(:disabled) {
                background: var(--color-accent-hover);
            }

            &:disabled {
                opacity: 0.75;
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

    .alert-banner {
        display: flex;
        align-items: center;
        gap: 0.6rem;
        padding: 0.72rem 1rem;
        border-radius: var(--radius-md);
        margin-bottom: 1.2rem;
        font-size: 0.84rem;
        font-weight: 500;

        code {
            background: rgba(0, 0, 0, 0.08);
            padding: 0.1rem 0.35rem;
            border-radius: 4px;
            font-size: 0.8rem;
        }

        &.error {
            background: var(--color-red-soft);
            border: 1px solid var(--color-red-border);
            color: var(--color-delete);
        }

        &.info {
            background: var(--color-warning-soft);
            border: 1px solid var(--color-warning-border);
            color: var(--color-warning);
        }
    }

    .empty-insights {
        background: var(--bg-card);
        border: 1px dashed var(--border-color);
        border-radius: var(--radius-lg);
        padding: 3.5rem 2rem;
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.75rem;

        .empty-icon {
            width: 52px;
            height: 52px;
            border-radius: var(--radius-lg);
            background: var(--color-accent-soft);
            color: var(--color-accent);
            border: 1px solid var(--color-accent-border);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.35rem;
        }

        h3 {
            font-size: 1.1rem;
            font-weight: 600;
            color: var(--text-title);
        }

        p {
            max-width: 520px;
            color: var(--text-muted);
            font-size: 0.875rem;
            line-height: 1.55;
        }

        .jump-btn {
            margin-top: 0.25rem;
            background: var(--color-accent-soft);
            border: 1px solid var(--color-accent-border);
            color: var(--color-accent);
            padding: 0.48rem 1rem;
            border-radius: var(--radius-md);
            font-weight: 600;
            font-size: 0.82rem;
            cursor: pointer;

            &:hover {
                background: var(--color-accent);
                color: #fff;
            }
        }
    }

    .loading-skeleton {
        display: flex;
        flex-direction: column;
        gap: 1rem;

        .sk-card {
            height: 120px;
            border-radius: var(--radius-lg);
            background: linear-gradient(90deg, var(--bg-card) 25%, var(--bg-card-inner) 50%, var(--bg-card) 75%);
            background-size: 800px 100%;
            animation: ${shimmer} 1.4s infinite linear;
            border: 1px solid var(--border-color);
        }

        .sk-hero { height: 170px; }

        .sk-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
            gap: 1rem;
        }
    }

    .report-body {
        display: flex;
        flex-direction: column;
        gap: 1.35rem;
    }

    .hero-card {
        display: flex;
        align-items: center;
        gap: 1.75rem;
        background: var(--bg-card);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-lg);
        padding: 1.5rem;
        box-shadow: var(--card-shadow);

        @media (max-width: 820px) {
            flex-direction: column;
            text-align: center;
        }

        .gauge-wrap {
            position: relative;
            width: 132px;
            height: 132px;
            flex-shrink: 0;

            .gauge-center {
                position: absolute;
                inset: 0;
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;

                .score-num {
                    font-size: 2rem;
                    font-weight: 700;
                    font-variant-numeric: tabular-nums;
                    line-height: 1;
                }

                .score-sub {
                    font-size: 0.74rem;
                    font-weight: 600;
                    color: var(--text-muted);
                    margin-top: 0.15rem;
                }
            }
        }

        .hero-content {
            flex: 1;
            display: flex;
            flex-direction: column;
            gap: 0.55rem;

            .hero-badges {
                display: flex;
                gap: 0.5rem;
                flex-wrap: wrap;

                @media (max-width: 820px) { justify-content: center; }

                .health-pill {
                    padding: 0.18rem 0.6rem;
                    border-radius: 999px;
                    font-size: 0.72rem;
                    font-weight: 600;
                    border: 1px solid transparent;
                }

                .month-pill {
                    padding: 0.18rem 0.6rem;
                    border-radius: 999px;
                    font-size: 0.72rem;
                    font-weight: 600;
                    background: var(--bg-card-inner);
                    color: var(--text-muted);
                    border: 1px solid var(--border-color);
                }
            }

            h2 {
                font-size: 1.2rem;
                font-weight: 700;
                color: var(--text-title);
            }

            .hero-summary {
                font-size: 0.875rem;
                line-height: 1.55;
                color: var(--text-body);
            }

            .kpi-strip {
                display: flex;
                flex-wrap: wrap;
                gap: 0.65rem;
                margin-top: 0.35rem;

                @media (max-width: 820px) { justify-content: center; }

                .kpi {
                    background: var(--bg-card-inner);
                    border: 1px solid var(--border-color);
                    border-radius: var(--radius-md);
                    padding: 0.48rem 0.85rem;
                    display: flex;
                    flex-direction: column;
                    gap: 0.1rem;

                    .k-label {
                        font-size: 0.66rem;
                        font-weight: 600;
                        text-transform: uppercase;
                        letter-spacing: 0.04em;
                        color: var(--text-muted);
                    }

                    .k-val {
                        font-size: 0.96rem;
                        font-weight: 700;
                        font-variant-numeric: tabular-nums;
                        color: var(--text-title);
                        &.green { color: var(--color-green); }
                        &.red { color: var(--color-delete); }
                        &.accent { color: var(--color-accent); }
                    }
                }
            }
        }
    }

    .report-section {
        display: flex;
        flex-direction: column;
        gap: 0.75rem;

        .sec-head-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 0.65rem;

            .savings-total-pill {
                display: inline-flex;
                align-items: center;
                gap: 0.4rem;
                background: var(--color-green-soft);
                color: var(--color-green);
                border: 1px solid var(--color-green-border);
                padding: 0.28rem 0.75rem;
                border-radius: 999px;
                font-size: 0.78rem;
                font-weight: 600;
            }
        }

        .sec-title {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            font-size: 1rem;
            font-weight: 600;
            color: var(--text-title);

            i { color: var(--color-accent); font-size: 0.9rem; }
        }
    }

    .highlights-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
        gap: 0.85rem;
    }

    .recs-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
        gap: 0.85rem;
    }

    .advice-row {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        gap: 0.9rem;

        @media (max-width: 820px) { grid-template-columns: 1fr; }

        .advice-card {
            background: var(--bg-card);
            border: 1px solid var(--border-color);
            border-radius: var(--radius-lg);
            padding: 1.15rem 1.25rem;
            box-shadow: var(--card-shadow);

            .adv-head {
                display: flex;
                align-items: center;
                gap: 0.5rem;
                margin-bottom: 0.4rem;

                i { font-size: 0.95rem; }
                h4 {
                    font-size: 0.92rem;
                    font-weight: 600;
                    color: var(--text-title);
                }
            }

            p {
                font-size: 0.85rem;
                line-height: 1.55;
                color: var(--text-body);
            }

            &.budget {
                border-left: 3px solid var(--color-accent);
                .adv-head i { color: var(--color-accent); }
            }

            &.tip {
                border-left: 3px solid var(--color-green);
                .adv-head i { color: var(--color-green); }
            }
        }
    }
`

const severityColors = {
    positive: '#059669',
    warning: '#d97706',
    danger: '#dc2626',
    info: '#1d4ed8'
}

const HighlightCard = styled.div`
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-left: 3px solid ${props => severityColors[props.$severity] || '#1d4ed8'};
    border-radius: var(--radius-md);
    padding: 0.95rem 1.1rem;
    display: flex;
    gap: 0.75rem;
    align-items: flex-start;
    box-shadow: var(--card-shadow);

    .hl-icon {
        color: ${props => severityColors[props.$severity] || '#1d4ed8'};
        font-size: 1rem;
        margin-top: 0.1rem;
    }

    h4 {
        font-size: 0.88rem;
        font-weight: 600;
        color: var(--text-title);
        margin-bottom: 0.2rem;
    }

    p {
        font-size: 0.82rem;
        line-height: 1.48;
        color: var(--text-muted);
    }
`

const priorityColors = {
    high: '#dc2626',
    medium: '#d97706',
    low: '#059669'
}

const RecCard = styled.div`
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg);
    padding: 1.1rem 1.15rem;
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
    box-shadow: var(--card-shadow);
    transition: border-color 0.15s ease;

    &:hover {
        border-color: var(--color-accent-border);
    }

    .rec-top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 0.5rem;
        flex-wrap: wrap;

        .rec-tags {
            display: flex;
            align-items: center;
            gap: 0.4rem;

            .prio-badge {
                font-size: 0.64rem;
                font-weight: 700;
                padding: 0.15rem 0.5rem;
                border-radius: 999px;
                letter-spacing: 0.04em;
                background: ${props => `${priorityColors[props.$priority] || '#1d4ed8'}18`};
                color: ${props => priorityColors[props.$priority] || '#1d4ed8'};
            }

            .cat-badge {
                font-size: 0.68rem;
                font-weight: 600;
                text-transform: capitalize;
                padding: 0.15rem 0.45rem;
                border-radius: var(--radius-sm);
                background: var(--bg-card-inner);
                color: var(--text-muted);
                border: 1px solid var(--border-color);
            }
        }

        .save-badge {
            font-size: 0.72rem;
            font-weight: 600;
            color: var(--color-green);
            background: var(--color-green-soft);
            padding: 0.16rem 0.5rem;
            border-radius: 999px;
        }
    }

    h4 {
        font-size: 0.94rem;
        font-weight: 600;
        color: var(--text-title);
    }

    p {
        font-size: 0.84rem;
        line-height: 1.5;
        color: var(--text-body);
    }
`

export default AIInsights
