import React, { useState } from 'react'
import styled from 'styled-components'
import avatar from '../../img/avatar.png'
import { signout } from '../../utils/icons'
import { menuItems } from '../../utils/menuItems'
import { useGlobalContext } from '../../context/globalContext'
import ProfileModal from '../ProfileModal/ProfileModal'
import CurrencyLockModal from '../CurrencyLockModal/CurrencyLockModal'

const CURRENCIES = [
    { symbol: '$', code: 'USD', name: 'US Dollar', icon: 'fa-dollar-sign' },
    { symbol: '₹', code: 'INR', name: 'Indian Rupee', icon: 'fa-indian-rupee-sign' },
    { symbol: '€', code: 'EUR', name: 'Euro', icon: 'fa-euro-sign' },
    { symbol: '£', code: 'GBP', name: 'British Pound', icon: 'fa-sterling-sign' },
]

const Navigation = ({ active, setActive }) => {
    const { user, logout, currency, lockedCurrency, changeCurrency, theme, toggleTheme } = useGlobalContext()
    const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)

    const currentCurrency = CURRENCIES.find(c => c.symbol === currency) || CURRENCIES[0]

    return (
        <NavStyled>
            <div className="top-section">
                {/* Brand Wordmark */}
                <div className="brand-row" onClick={() => setActive(1)}>
                    <div className="brand-mark">
                        <i className="fa-solid fa-layer-group"></i>
                    </div>
                    <div className="brand-text">
                        <span className="brand-name">MoneyLens</span>
                        <span className="brand-sub">Expense Management</span>
                    </div>
                </div>

                {/* Primary Navigation */}
                <div className="nav-group">
                    <span className="group-label">Menu</span>
                    <ul className="menu-items">
                        {menuItems.map((item) => (
                            <li
                                key={item.id}
                                onClick={() => setActive(item.id)}
                                className={active === item.id ? 'active' : ''}
                            >
                                <span className="nav-icon">{item.icon}</span>
                                <span className="nav-title">{item.title}</span>
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Workspace Controls */}
                <div className="controls-box">
                    <div className="currency-selector">
                        <div className="currency-top-row">
                            <span className="control-label">Currency</span>
                            <span
                                className="current-currency-badge"
                                title={lockedCurrency
                                    ? `Locked to ${currentCurrency.name} because transactions already exist`
                                    : `Active currency: ${currentCurrency.name}`}
                            >
                                <i className={`fa-solid ${lockedCurrency ? 'fa-lock' : currentCurrency.icon}`}></i>
                                <span>{currentCurrency.code}</span>
                            </span>
                        </div>
                        <div className="currency-pills">
                            {CURRENCIES.map(c => {
                                const isActive = currency === c.symbol
                                const isLockedOther = Boolean(lockedCurrency && lockedCurrency !== c.symbol)
                                return (
                                    <button
                                        key={c.symbol}
                                        type="button"
                                        className={`curr-btn ${isActive ? 'active' : ''} ${isLockedOther ? 'locked' : ''}`}
                                        onClick={() => changeCurrency(c.symbol)}
                                        title={isLockedOther
                                            ? `Locked to ${currentCurrency.name} (${currentCurrency.symbol}) — click for details`
                                            : `${c.name} (${c.symbol})`}
                                    >
                                        <i className={`fa-solid ${c.icon}`}></i>
                                        <span className="symbol-char">{c.symbol}</span>
                                    </button>
                                )
                            })}
                        </div>
                    </div>

                    <div className="divider-line"></div>

                    <div className="theme-toggle">
                        <span className="control-label">Appearance</span>
                        <button
                            type="button"
                            className="theme-btn"
                            onClick={toggleTheme}
                            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} Mode`}
                        >
                            <i className={`fa-solid ${theme === 'dark' ? 'fa-moon' : 'fa-sun'}`}></i>
                            <span>{theme === 'dark' ? 'Dark' : 'Light'}</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Bottom Account Section */}
            <div className="bottom-section">
                <div
                    className="user-con"
                    onClick={() => setIsProfileModalOpen(true)}
                    title="Click to customize profile picture & name"
                >
                    <div className="avatar-wrapper">
                        {user?.avatar && user.avatar.length <= 4 ? (
                            <div className="emoji-avatar">{user.avatar}</div>
                        ) : (
                            <img src={user?.avatar || avatar} alt="avatar" />
                        )}
                        <div
                            className="edit-overlay"
                            title="Edit Profile"
                            onClick={(e) => {
                                e.stopPropagation();
                                setIsProfileModalOpen(true);
                            }}
                        >
                            <i className="fa-solid fa-camera"></i>
                        </div>
                    </div>
                    <div className="text">
                        <h2>{user?.name || 'Prince'}</h2>
                        <p>{user?.tagline || 'Personal Account'}</p>
                    </div>
                    <i className="fa-solid fa-ellipsis-vertical profile-more"></i>
                </div>

                <button type="button" className="signout-btn" onClick={logout}>
                    {signout}
                    <span>Sign Out</span>
                </button>
            </div>

            <ProfileModal
                isOpen={isProfileModalOpen}
                onClose={() => setIsProfileModalOpen(false)}
            />
            <CurrencyLockModal />
        </NavStyled>
    )
}

const NavStyled = styled.nav`
    width: 264px;
    min-width: 264px;
    height: 100vh;
    background: var(--bg-sidebar);
    border-right: 1px solid var(--border-color);
    padding: 1.25rem 1rem;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    gap: 1rem;
    overflow-y: auto;
    transition: background-color 0.2s ease, border-color 0.2s ease;

    .top-section {
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
    }

    .brand-row {
        display: flex;
        align-items: center;
        gap: 0.7rem;
        padding: 0.25rem 0.45rem;
        cursor: pointer;

        .brand-mark {
            width: 34px;
            height: 34px;
            border-radius: 8px;
            background: var(--color-accent);
            color: #ffffff;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 0.95rem;
            flex-shrink: 0;
        }

        .brand-text {
            display: flex;
            flex-direction: column;
            line-height: 1.15;

            .brand-name {
                font-size: 1rem;
                font-weight: 700;
                color: var(--text-title);
                letter-spacing: -0.02em;
            }

            .brand-sub {
                font-size: 0.7rem;
                font-weight: 500;
                color: var(--text-muted);
            }
        }
    }

    .nav-group {
        display: flex;
        flex-direction: column;
        gap: 0.45rem;

        .group-label {
            font-size: 0.7rem;
            font-weight: 600;
            text-transform: uppercase;
            letter-spacing: 0.06em;
            color: var(--text-muted);
            padding: 0 0.65rem;
        }
    }

    .menu-items {
        display: flex;
        flex-direction: column;
        gap: 0.2rem;

        li {
            display: flex;
            align-items: center;
            gap: 0.75rem;
            padding: 0.6rem 0.75rem;
            border-radius: var(--radius-md);
            font-size: 0.875rem;
            font-weight: 500;
            color: var(--text-body);
            cursor: pointer;
            position: relative;
            transition: background-color 0.15s ease, color 0.15s ease;

            .nav-icon {
                width: 20px;
                display: inline-flex;
                align-items: center;
                justify-content: center;
                font-size: 0.92rem;
                color: var(--text-muted);
            }

            &:hover {
                background: var(--bg-card-hover);
                color: var(--text-title);
                .nav-icon {
                    color: var(--color-accent);
                }
            }

            &.active {
                background: var(--color-accent-soft);
                color: var(--color-accent);
                font-weight: 600;

                .nav-icon {
                    color: var(--color-accent);
                }

                &::before {
                    content: "";
                    position: absolute;
                    left: 0;
                    top: 20%;
                    height: 60%;
                    width: 3px;
                    background: var(--color-accent);
                    border-radius: 0 3px 3px 0;
                }
            }
        }
    }

    .controls-box {
        background: var(--bg-card-inner);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-lg);
        padding: 0.8rem;
        display: flex;
        flex-direction: column;
        gap: 0.75rem;

        .control-label {
            font-size: 0.72rem;
            font-weight: 600;
            color: var(--text-muted);
            text-transform: uppercase;
            letter-spacing: 0.04em;
        }

        .divider-line {
            height: 1px;
            background: var(--border-color);
        }

        .currency-selector {
            display: flex;
            flex-direction: column;
            gap: 0.5rem;

            .currency-top-row {
                display: flex;
                align-items: center;
                justify-content: space-between;

                .current-currency-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 0.3rem;
                    background: var(--color-accent-soft);
                    color: var(--color-accent);
                    border: 1px solid var(--color-accent-border);
                    padding: 0.12rem 0.45rem;
                    border-radius: var(--radius-sm);
                    font-size: 0.72rem;
                    font-weight: 600;
                }
            }

            .currency-pills {
                display: grid;
                grid-template-columns: repeat(4, 1fr);
                gap: 0.3rem;

                .curr-btn {
                    background: var(--bg-card);
                    border: 1px solid var(--border-color);
                    border-radius: var(--radius-sm);
                    padding: 0.35rem 0.15rem;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    gap: 0.2rem;
                    color: var(--text-body);
                    transition: all 0.15s ease;

                    i {
                        font-size: 0.75rem;
                        color: inherit;
                    }

                    .symbol-char {
                        font-size: 0.78rem;
                        font-weight: 600;
                        color: inherit;
                    }

                    &:hover {
                        border-color: var(--color-accent);
                        color: var(--color-accent);
                    }

                    &.active {
                        background: var(--color-accent);
                        border-color: var(--color-accent);
                        color: #ffffff;
                    }

                    &.locked {
                        opacity: 0.55;
                        &:hover {
                            opacity: 0.85;
                            border-color: var(--color-warning);
                            color: var(--color-warning);
                        }
                    }
                }
            }
        }

        .theme-toggle {
            display: flex;
            align-items: center;
            justify-content: space-between;

            .theme-btn {
                display: inline-flex;
                align-items: center;
                gap: 0.4rem;
                background: var(--bg-card);
                border: 1px solid var(--border-color);
                border-radius: var(--radius-sm);
                padding: 0.28rem 0.65rem;
                font-size: 0.78rem;
                font-weight: 600;
                color: var(--text-title);
                cursor: pointer;
                transition: all 0.15s ease;

                i {
                    color: var(--color-accent);
                    font-size: 0.78rem;
                }

                &:hover {
                    border-color: var(--color-accent);
                }
            }
        }
    }

    .bottom-section {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        padding-top: 0.85rem;
        border-top: 1px solid var(--border-color);

        .user-con {
            display: flex;
            align-items: center;
            gap: 0.7rem;
            padding: 0.5rem;
            border-radius: var(--radius-md);
            cursor: pointer;
            transition: background-color 0.15s ease;

            &:hover {
                background: var(--bg-card-hover);
                .edit-overlay {
                    opacity: 1;
                }
            }

            .avatar-wrapper {
                position: relative;
                width: 40px;
                height: 40px;
                flex-shrink: 0;

                img {
                    width: 40px;
                    height: 40px;
                    border-radius: 50%;
                    object-fit: cover;
                    border: 1.5px solid var(--border-color);
                    background: var(--bg-card-inner);
                }

                .emoji-avatar {
                    width: 40px;
                    height: 40px;
                    border-radius: 50%;
                    background: var(--color-accent-soft);
                    border: 1.5px solid var(--color-accent-border);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 1.3rem;
                }

                .edit-overlay {
                    position: absolute;
                    bottom: -2px;
                    right: -2px;
                    width: 18px;
                    height: 18px;
                    border-radius: 50%;
                    background: var(--color-accent);
                    color: #ffffff;
                    border: 2px solid var(--bg-sidebar);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 0.52rem;
                    opacity: 0.9;
                    transition: opacity 0.15s ease;
                }
            }

            .text {
                flex: 1;
                min-width: 0;

                h2 {
                    font-size: 0.85rem;
                    font-weight: 600;
                    color: var(--text-title);
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                p {
                    font-size: 0.74rem;
                    color: var(--text-muted);
                    white-space: nowrap;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }
            }

            .profile-more {
                color: var(--text-muted);
                font-size: 0.8rem;
            }
        }

        .signout-btn {
            width: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 0.5rem;
            padding: 0.55rem 0.85rem;
            border-radius: var(--radius-md);
            background: transparent;
            border: 1px solid var(--border-color);
            color: var(--text-body);
            font-size: 0.82rem;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.15s ease;

            &:hover {
                background: var(--color-red-soft);
                border-color: var(--color-red-border);
                color: var(--color-delete);
            }
        }
    }
`;

export default Navigation;
