import { createGlobalStyle } from 'styled-components'

export const GlobalStyle = createGlobalStyle`
    * {
        margin: 0;
        padding: 0;
        box-sizing: border-box;
        list-style: none;
    }

    :root {
        /* Corporate Blue & White Light Theme */
        --bg-app: #f4f7fb;
        --bg-sidebar: #ffffff;
        --bg-main-box: #f4f7fb;
        --bg-card: #ffffff;
        --bg-card-glass: #ffffff;
        --bg-card-hover: #f8fafc;
        --bg-card-inner: #f8fafc;
        --border-color: #e2e8f0;
        --border-subtle: #edf2f7;

        --text-title: #0f172a;
        --text-body: #334155;
        --text-muted: #64748b;

        --bg-input: #ffffff;
        --input-border: #cbd5e1;
        --input-text: #0f172a;

        --card-shadow: 0 1px 2px rgba(15, 23, 42, 0.04), 0 1px 3px rgba(15, 23, 42, 0.03);
        --card-shadow-hover: 0 4px 12px rgba(15, 23, 42, 0.06);

        --primary-color: #0f172a;
        --primary-color2: #475569;
        --primary-color3: #94a3b8;

        --color-accent: #1d4ed8;
        --color-accent-hover: #1e40af;
        --color-accent-soft: #eff6ff;
        --color-accent-border: #bfdbfe;

        --color-green: #059669;
        --color-green-soft: #ecfdf5;
        --color-green-border: #a7f3d0;

        --color-delete: #dc2626;
        --color-red-soft: #fef2f2;
        --color-red-border: #fecaca;

        --color-warning: #b45309;
        --color-warning-soft: #fffbeb;
        --color-warning-border: #fde68a;

        --color-grey: #64748b;
        --radius-sm: 6px;
        --radius-md: 8px;
        --radius-lg: 12px;
    }

    [data-theme="dark"], body[data-theme="dark"] {
        /* Executive Navy Dark Theme */
        --bg-app: #0a1220;
        --bg-sidebar: #0f1b2e;
        --bg-main-box: #0a1220;
        --bg-card: #0f1b2e;
        --bg-card-glass: #0f1b2e;
        --bg-card-hover: #14233b;
        --bg-card-inner: #14233b;
        --border-color: #1e3150;
        --border-subtle: #162640;

        --text-title: #f1f5f9;
        --text-body: #cbd5e1;
        --text-muted: #94a3b8;

        --bg-input: #0b1627;
        --input-border: #253a5c;
        --input-text: #f1f5f9;

        --card-shadow: 0 1px 3px rgba(0, 0, 0, 0.35);
        --card-shadow-hover: 0 4px 16px rgba(0, 0, 0, 0.45);

        --primary-color: #f1f5f9;
        --primary-color2: #cbd5e1;
        --primary-color3: #64748b;

        --color-accent: #3b82f6;
        --color-accent-hover: #2563eb;
        --color-accent-soft: rgba(59, 130, 246, 0.14);
        --color-accent-border: rgba(59, 130, 246, 0.35);

        --color-green: #10b981;
        --color-green-soft: rgba(16, 185, 129, 0.12);
        --color-green-border: rgba(16, 185, 129, 0.32);

        --color-delete: #ef4444;
        --color-red-soft: rgba(239, 68, 68, 0.12);
        --color-red-border: rgba(239, 68, 68, 0.32);

        --color-warning: #f59e0b;
        --color-warning-soft: rgba(245, 158, 11, 0.12);
        --color-warning-border: rgba(245, 158, 11, 0.32);

        --color-grey: #64748b;
    }

    body {
        font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
        line-height: 1.5;
        overflow: hidden;
        color: var(--text-body);
        background: var(--bg-app);
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        transition: background-color 0.2s ease, color 0.2s ease;
    }

    button, input, textarea, select {
        font-family: inherit;
    }

    h1, h2, h3, h4, h5, h6 {
        color: var(--text-title);
        font-weight: 600;
        letter-spacing: -0.02em;
    }

    /* Professional minimal scrollbar */
    ::-webkit-scrollbar {
        width: 6px;
        height: 6px;
    }
    ::-webkit-scrollbar-track {
        background: transparent;
    }
    ::-webkit-scrollbar-thumb {
        background: var(--input-border);
        border-radius: 999px;
    }
    ::-webkit-scrollbar-thumb:hover {
        background: var(--text-muted);
    }

    .error {
        color: var(--color-delete);
        background: var(--color-red-soft);
        border: 1px solid var(--color-red-border);
        border-radius: var(--radius-md);
        padding: 0.6rem 0.85rem;
        font-size: 0.84rem;
        font-weight: 500;
    }
`;
