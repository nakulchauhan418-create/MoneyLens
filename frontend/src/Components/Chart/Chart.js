import React from 'react'
import {
    Chart as ChartJs,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    Filler,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import styled from 'styled-components'
import { useGlobalContext } from '../../context/globalContext'
import { dateFormat } from '../../utils/dateFormat'

ChartJs.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    ArcElement,
    Filler,
)

function Chart() {
    const { incomes, expenses, currency, theme } = useGlobalContext()
    const isDark = theme === 'dark'

    const allDates = Array.from(new Set([
        ...incomes.map(i => dateFormat(i.date)),
        ...expenses.map(e => dateFormat(e.date))
    ])).slice(-10)

    const data = {
        labels: allDates.length > 0 ? allDates : ['Day 1', 'Day 2', 'Day 3', 'Day 4'],
        datasets: [
            {
                label: 'Income',
                data: allDates.length > 0
                    ? allDates.map(d =>
                        incomes
                            .filter(i => dateFormat(i.date) === d)
                            .reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0)
                    )
                    : [0, 0, 0, 0],
                borderColor: isDark ? '#3b82f6' : '#1d4ed8',
                backgroundColor: isDark ? 'rgba(59, 130, 246, 0.14)' : 'rgba(29, 78, 216, 0.08)',
                fill: true,
                tension: 0.3,
                borderWidth: 2,
                pointRadius: 3.5,
                pointBackgroundColor: isDark ? '#3b82f6' : '#1d4ed8',
                pointBorderColor: isDark ? '#0f1b2e' : '#ffffff',
                pointBorderWidth: 1.5,
                pointHoverRadius: 5,
            },
            {
                label: 'Expenses',
                data: allDates.length > 0
                    ? allDates.map(d =>
                        expenses
                            .filter(e => dateFormat(e.date) === d)
                            .reduce((sum, e) => sum + (parseFloat(e.amount) || 0), 0)
                    )
                    : [0, 0, 0, 0],
                borderColor: isDark ? '#94a3b8' : '#64748b',
                backgroundColor: isDark ? 'rgba(148, 163, 184, 0.1)' : 'rgba(100, 116, 139, 0.06)',
                fill: true,
                tension: 0.3,
                borderWidth: 2,
                borderDash: [4, 3],
                pointRadius: 3.5,
                pointBackgroundColor: isDark ? '#94a3b8' : '#64748b',
                pointBorderColor: isDark ? '#0f1b2e' : '#ffffff',
                pointBorderWidth: 1.5,
                pointHoverRadius: 5,
            }
        ]
    }

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
            mode: 'index',
            intersect: false,
        },
        plugins: {
            legend: {
                position: 'top',
                align: 'end',
                labels: {
                    font: { family: "'Inter', sans-serif", weight: '500', size: 12 },
                    usePointStyle: true,
                    pointStyle: 'circle',
                    boxWidth: 7,
                    padding: 16,
                    color: isDark ? '#cbd5e1' : '#334155'
                }
            },
            tooltip: {
                backgroundColor: '#0f172a',
                borderColor: isDark ? '#1e3150' : '#334155',
                borderWidth: 1,
                padding: 10,
                titleFont: { family: "'Inter', sans-serif", size: 12, weight: '600' },
                bodyFont: { family: "'Inter', sans-serif", size: 12 },
                cornerRadius: 6,
                callbacks: {
                    label: function (context) {
                        return ` ${context.dataset.label}: ${currency}${Number(context.raw).toLocaleString()}`;
                    }
                }
            }
        },
        scales: {
            x: {
                grid: { display: false },
                ticks: {
                    font: { family: "'Inter', sans-serif", size: 11 },
                    color: isDark ? '#64748b' : '#64748b'
                }
            },
            y: {
                grid: { color: isDark ? 'rgba(30, 49, 80, 0.7)' : '#edf2f7' },
                border: { display: false },
                ticks: {
                    font: { family: "'Inter', sans-serif", size: 11 },
                    color: isDark ? '#64748b' : '#64748b',
                    callback: function (val) { return currency + Number(val).toLocaleString(); }
                }
            }
        }
    }

    return (
        <ChartStyled>
            <div className="chart-header">
                <div>
                    <h3>Cash Flow Trend</h3>
                    <p>Income vs. expenses across recent transaction dates</p>
                </div>
                <span className="status-tag">Updated</span>
            </div>
            <div className="canvas-wrapper">
                <Line data={data} options={options} />
            </div>
        </ChartStyled>
    )
}

const ChartStyled = styled.div`
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    box-shadow: var(--card-shadow);
    padding: 1.25rem;
    border-radius: var(--radius-lg);
    height: 100%;
    display: flex;
    flex-direction: column;

    .chart-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 0.5rem;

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

        .status-tag {
            font-size: 0.7rem;
            font-weight: 600;
            color: var(--color-accent);
            background: var(--color-accent-soft);
            border: 1px solid var(--color-accent-border);
            padding: 0.18rem 0.55rem;
            border-radius: 999px;
        }
    }

    .canvas-wrapper {
        flex: 1;
        position: relative;
        min-height: 240px;
    }
`;

export default Chart;
