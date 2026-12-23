import React from 'react'
import styled, { keyframes } from 'styled-components'
import { useGlobalContext } from '../../context/globalContext'

function Toast() {
    const { toast, closeToast } = useGlobalContext()

    if (!toast || !toast.visible) return null

    const getIcon = () => {
        switch (toast.type) {
            case 'success':
                return <i className="fa-solid fa-circle-check"></i>
            case 'danger':
                return <i className="fa-solid fa-circle-exclamation"></i>
            case 'info':
            default:
                return <i className="fa-solid fa-circle-info"></i>
        }
    }

    return (
        <ToastStyled $type={toast.type}>
            <div className="toast-icon">{getIcon()}</div>
            <span className="toast-msg">{toast.message}</span>
            <button className="toast-close" onClick={closeToast} title="Dismiss" aria-label="Dismiss notification">
                <i className="fa-solid fa-xmark"></i>
            </button>
        </ToastStyled>
    )
}

const slideIn = keyframes`
    from {
        transform: translateY(-10px);
        opacity: 0;
    }
    to {
        transform: translateY(0);
        opacity: 1;
    }
`

const ToastStyled = styled.div`
    position: fixed;
    top: 1.25rem;
    right: 1.5rem;
    z-index: 999999;
    display: flex;
    align-items: center;
    gap: 0.65rem;
    padding: 0.7rem 1rem;
    border-radius: 8px;
    background: var(--bg-card);
    color: var(--text-title);
    border: 1px solid var(--border-color);
    border-left: 4px solid ${props =>
        props.$type === 'success' ? 'var(--color-green)' :
        props.$type === 'danger' ? 'var(--color-delete)' :
        'var(--color-accent)'};
    box-shadow: 0 10px 25px rgba(15, 23, 42, 0.12);
    font-size: 0.875rem;
    font-weight: 500;
    animation: ${slideIn} 0.2s ease-out;

    .toast-icon {
        font-size: 1rem;
        color: ${props =>
            props.$type === 'success' ? 'var(--color-green)' :
            props.$type === 'danger' ? 'var(--color-delete)' :
            'var(--color-accent)'};
    }

    .toast-msg {
        max-width: 340px;
    }

    .toast-close {
        background: transparent;
        border: none;
        color: var(--text-muted);
        font-size: 0.85rem;
        cursor: pointer;
        padding: 0.15rem 0.3rem;
        margin-left: 0.35rem;
        border-radius: 4px;
        &:hover {
            color: var(--text-title);
            background: var(--bg-card-inner);
        }
    }
`;

export default Toast;
