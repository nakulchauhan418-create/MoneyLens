import React, { useState, useMemo } from 'react'
import styled from 'styled-components'
import defaultAvatar from '../../img/avatar.png'
import { useGlobalContext } from '../../context/globalContext'

function Auth() {
    const [isLogin, setIsLogin] = useState(true)
    const [name, setName] = useState('')
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [authError, setAuthError] = useState('')

    const { login, register, theme, toggleTheme } = useGlobalContext()

    const matchedAccount = useMemo(() => {
        if (!email.trim()) return null
        try {
            const rawAccounts = localStorage.getItem('expense_tracker_accounts')
            const accounts = rawAccounts ? JSON.parse(rawAccounts) : []
            return accounts.find(acc => acc.email && acc.email.toLowerCase() === email.trim().toLowerCase()) || null
        } catch {
            return null
        }
    }, [email])

    const handleSubmit = (e) => {
        e.preventDefault()
        setAuthError('')

        if (!email.trim() || !password.trim()) {
            setAuthError('Email and password are required.')
            return
        }

        if (isLogin) {
            const success = login(email, password)
            if (!success) {
                setAuthError('Invalid email or password.')
            }
        } else {
            if (!name.trim()) {
                setAuthError('Please enter your full name.')
                return
            }
            if (password.length < 4) {
                setAuthError('Password must be at least 4 characters.')
                return
            }
            const res = register(name, email, password)
            if (!res.success) {
                setAuthError(res.message || 'Registration failed.')
            }
        }
    }

    const handleDemoLogin = () => {
        login('prince@demo.com', 'demo123', 'Prince')
    }

    const activeAvatar = matchedAccount?.avatar || null
    const isEmojiAvatar = activeAvatar && activeAvatar.length <= 4

    return (
        <AuthContainer>
            <div className="auth-topbar">
                <div className="top-brand">
                    <div className="mark"><i className="fa-solid fa-layer-group"></i></div>
                    <span>MoneyLens</span>
                </div>
                <button
                    type="button"
                    className="auth-theme-btn"
                    onClick={toggleTheme}
                    title="Toggle Theme"
                >
                    <i className={`fa-solid ${theme === 'dark' ? 'fa-moon' : 'fa-sun'}`}></i>
                    <span>{theme === 'dark' ? 'Dark' : 'Light'}</span>
                </button>
            </div>

            <AuthCard>
                <div className="auth-header">
                    <div className="avatar-preview">
                        {isEmojiAvatar ? (
                            <div className="emoji-avatar">{activeAvatar}</div>
                        ) : (
                            <img src={activeAvatar || defaultAvatar} alt="Account avatar" />
                        )}
                    </div>
                    <h2>{matchedAccount?.name ? `Welcome back, ${matchedAccount.name}` : (isLogin ? 'Sign in to MoneyLens' : 'Create your account')}</h2>
                    <p>{isLogin ? 'Access your expense dashboard, budgets, and AI insights' : 'Start managing personal finances with precision'}</p>
                </div>

                <div className="auth-tabs">
                    <button
                        type="button"
                        className={isLogin ? 'active' : ''}
                        onClick={() => { setIsLogin(true); setAuthError('') }}
                    >
                        Sign In
                    </button>
                    <button
                        type="button"
                        className={!isLogin ? 'active' : ''}
                        onClick={() => { setIsLogin(false); setAuthError('') }}
                    >
                        Register
                    </button>
                </div>

                {authError && <p className="error">{authError}</p>}

                <form onSubmit={handleSubmit}>
                    {!isLogin && (
                        <div className="field-group">
                            <label>Full Name</label>
                            <div className="input-control">
                                <i className="fa-regular fa-user"></i>
                                <input
                                    type="text"
                                    placeholder="Prince Chauhan"
                                    value={name}
                                    onChange={(e) => { setName(e.target.value); setAuthError('') }}
                                    required
                                />
                            </div>
                        </div>
                    )}
                    <div className="field-group">
                        <label>Email Address</label>
                        <div className="input-control">
                            <i className="fa-regular fa-envelope"></i>
                            <input
                                type="email"
                                placeholder="name@example.com"
                                value={email}
                                onChange={(e) => { setEmail(e.target.value); setAuthError('') }}
                                required
                            />
                        </div>
                    </div>
                    <div className="field-group">
                        <label>Password</label>
                        <div className="input-control">
                            <i className="fa-solid fa-lock"></i>
                            <input
                                type="password"
                                placeholder="Enter password"
                                value={password}
                                onChange={(e) => { setPassword(e.target.value); setAuthError('') }}
                                required
                            />
                        </div>
                    </div>

                    <button type="submit" className="primary-submit">
                        {isLogin ? 'Sign In' : 'Create Account'}
                        <i className="fa-solid fa-arrow-right"></i>
                    </button>
                </form>

                <div className="divider"><span>or</span></div>

                <button type="button" className="demo-btn" onClick={handleDemoLogin}>
                    <i className="fa-solid fa-user-check"></i> Continue with Demo Account (Prince)
                </button>

                <div className="switch-mode">
                    {isLogin ? "Don't have an account?" : 'Already have an account?'}{' '}
                    <button type="button" onClick={() => { setIsLogin(!isLogin); setAuthError('') }}>
                        {isLogin ? 'Create account' : 'Sign in'}
                    </button>
                </div>
            </AuthCard>
        </AuthContainer>
    )
}

const AuthContainer = styled.div`
    min-height: 100vh;
    width: 100%;
    background: var(--bg-app);
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    padding: 1.5rem;
    position: relative;

    .auth-topbar {
        position: fixed;
        top: 0;
        left: 0;
        right: 0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 1rem 2rem;

        .top-brand {
            display: flex;
            align-items: center;
            gap: 0.6rem;
            font-size: 1rem;
            font-weight: 700;
            color: var(--text-title);

            .mark {
                width: 30px;
                height: 30px;
                border-radius: 7px;
                background: var(--color-accent);
                color: #fff;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 0.85rem;
            }
        }

        .auth-theme-btn {
            display: inline-flex;
            align-items: center;
            gap: 0.45rem;
            background: var(--bg-card);
            border: 1px solid var(--border-color);
            border-radius: var(--radius-md);
            padding: 0.4rem 0.75rem;
            font-size: 0.8rem;
            font-weight: 600;
            color: var(--text-title);
            cursor: pointer;
            box-shadow: var(--card-shadow);

            i {
                color: var(--color-accent);
            }

            &:hover {
                border-color: var(--color-accent);
            }
        }
    }
`;

const AuthCard = styled.div`
    width: 100%;
    max-width: 420px;
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-top: 3px solid var(--color-accent);
    border-radius: var(--radius-lg);
    padding: 2rem 2rem 1.75rem;
    box-shadow: 0 8px 30px rgba(15, 23, 42, 0.06);
    display: flex;
    flex-direction: column;
    gap: 1.15rem;

    .auth-header {
        text-align: center;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.35rem;

        .avatar-preview {
            margin-bottom: 0.35rem;

            img {
                width: 60px;
                height: 60px;
                border-radius: 50%;
                object-fit: cover;
                border: 2px solid var(--color-accent-border);
                background: var(--bg-card-inner);
            }

            .emoji-avatar {
                width: 60px;
                height: 60px;
                border-radius: 50%;
                background: var(--color-accent-soft);
                border: 2px solid var(--color-accent-border);
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 1.9rem;
            }
        }

        h2 {
            color: var(--text-title);
            font-size: 1.25rem;
            font-weight: 700;
        }

        p {
            color: var(--text-muted);
            font-size: 0.84rem;
        }
    }

    .auth-tabs {
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        background: var(--bg-card-inner);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md);
        padding: 0.2rem;
        gap: 0.2rem;

        button {
            padding: 0.48rem;
            border: none;
            background: transparent;
            font-size: 0.84rem;
            font-weight: 600;
            color: var(--text-muted);
            border-radius: 6px;
            cursor: pointer;
            transition: all 0.15s ease;

            &.active {
                background: var(--bg-card);
                color: var(--color-accent);
                box-shadow: 0 1px 2px rgba(15, 23, 42, 0.08);
            }
        }
    }

    form {
        display: flex;
        flex-direction: column;
        gap: 0.9rem;

        .field-group {
            display: flex;
            flex-direction: column;
            gap: 0.3rem;

            label {
                font-size: 0.78rem;
                font-weight: 600;
                color: var(--text-body);
            }
        }

        .input-control {
            position: relative;
            display: flex;
            align-items: center;

            i {
                position: absolute;
                left: 0.85rem;
                color: var(--text-muted);
                font-size: 0.84rem;
            }

            input {
                width: 100%;
                font-size: 0.875rem;
                outline: none;
                padding: 0.62rem 0.9rem 0.62rem 2.35rem;
                border-radius: var(--radius-md);
                border: 1px solid var(--input-border);
                background: var(--bg-input);
                color: var(--input-text);
                transition: border-color 0.15s ease, box-shadow 0.15s ease;

                &::placeholder {
                    color: var(--text-muted);
                }
                &:focus {
                    border-color: var(--color-accent);
                    box-shadow: 0 0 0 3px var(--color-accent-soft);
                }
            }
        }

        .primary-submit {
            margin-top: 0.25rem;
            width: 100%;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 0.5rem;
            padding: 0.68rem 1rem;
            border-radius: var(--radius-md);
            border: none;
            background: var(--color-accent);
            color: #ffffff;
            font-size: 0.88rem;
            font-weight: 600;
            cursor: pointer;
            transition: background-color 0.15s ease;

            &:hover {
                background: var(--color-accent-hover);
            }
        }
    }

    .divider {
        display: flex;
        align-items: center;
        gap: 0.75rem;
        color: var(--text-muted);
        font-size: 0.75rem;
        text-transform: uppercase;
        letter-spacing: 0.05em;

        &::before, &::after {
            content: '';
            flex: 1;
            height: 1px;
            background: var(--border-color);
        }
    }

    .demo-btn {
        width: 100%;
        background: var(--bg-card);
        border: 1px solid var(--border-color);
        border-radius: var(--radius-md);
        padding: 0.6rem 1rem;
        color: var(--text-title);
        font-size: 0.84rem;
        font-weight: 600;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        gap: 0.5rem;
        transition: all 0.15s ease;

        i {
            color: var(--color-accent);
        }

        &:hover {
            background: var(--color-accent-soft);
            border-color: var(--color-accent-border);
            color: var(--color-accent);
        }
    }

    .switch-mode {
        text-align: center;
        font-size: 0.82rem;
        color: var(--text-muted);

        button {
            border: none;
            background: transparent;
            color: var(--color-accent);
            font-weight: 600;
            font-size: 0.82rem;
            cursor: pointer;
            &:hover {
                text-decoration: underline;
            }
        }
    }
`;

export default Auth;
