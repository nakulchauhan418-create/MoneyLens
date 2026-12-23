import React, { useState, useRef, useEffect } from 'react'
import ReactDOM from 'react-dom'
import styled from 'styled-components'
import defaultAvatar from '../../img/avatar.png'
import { useGlobalContext } from '../../context/globalContext'

const PRESET_AVATARS = [
    { id: 'tech', label: 'Tech', icon: '💻' },
    { id: 'business', label: 'Pro', icon: '💼' },
    { id: 'rocket', label: 'Growth', icon: '🚀' },
    { id: 'diamond', label: 'VIP', icon: '💎' },
    { id: 'crown', label: 'Exec', icon: '👑' },
    { id: 'fire', label: 'Investor', icon: '📈' },
]

function ProfileModal({ isOpen, onClose }) {
    const { user, updateProfile } = useGlobalContext()

    const [name, setName] = useState(user?.name || '')
    const [tagline, setTagline] = useState(user?.tagline || 'Personal Account')
    const [avatarPreview, setAvatarPreview] = useState(user?.avatar || null)
    const [selectedPreset, setSelectedPreset] = useState(null)
    const [statusMsg, setStatusMsg] = useState('')

    const fileInputRef = useRef(null)

    useEffect(() => {
        if (isOpen) {
            setName(user?.name || '')
            setTagline(user?.tagline || 'Personal Account')
            setAvatarPreview(user?.avatar || null)
            setSelectedPreset(null)
            setStatusMsg('')
        }
    }, [isOpen, user])

    if (!isOpen) return null

    const handleFileChange = (e) => {
        const file = e.target.files[0]
        if (file) {
            if (file.size > 2 * 1024 * 1024) {
                setStatusMsg('Image size should be under 2MB')
                return
            }
            const reader = new FileReader()
            reader.onloadend = () => {
                setAvatarPreview(reader.result)
                setSelectedPreset(null)
                setStatusMsg('')
            }
            reader.readAsDataURL(file)
        }
    }

    const handleSelectPreset = (preset) => {
        setSelectedPreset(preset.icon)
        setAvatarPreview(preset.icon)
        setStatusMsg('')
    }

    const handleSave = (e) => {
        e.preventDefault()
        if (!name.trim()) {
            setStatusMsg('Name cannot be empty')
            return
        }

        updateProfile({
            name: name.trim(),
            tagline: tagline.trim() || 'Personal Account',
            avatar: avatarPreview
        })

        setStatusMsg('Profile updated successfully!')
        setTimeout(() => {
            onClose()
        }, 250)
    }

    const isEmojiAvatar = typeof avatarPreview === 'string' && avatarPreview.length <= 4

    return ReactDOM.createPortal(
        <ModalBackdrop onClick={onClose}>
            <ModalCard onClick={(e) => e.stopPropagation()}>
                <div className="modal-header">
                    <div>
                        <h2>Profile Settings</h2>
                        <p>Update your display name, role, and profile photo</p>
                    </div>
                    <button className="close-btn" type="button" onClick={onClose} aria-label="Close">
                        <i className="fa-solid fa-xmark"></i>
                    </button>
                </div>

                <form onSubmit={handleSave}>
                    <div className="avatar-section">
                        <div className="avatar-preview-wrapper">
                            {isEmojiAvatar ? (
                                <div className="emoji-avatar">{avatarPreview}</div>
                            ) : (
                                <img
                                    src={avatarPreview || defaultAvatar}
                                    alt="Profile Avatar"
                                    className="avatar-img"
                                />
                            )}
                            <button
                                type="button"
                                className="upload-badge"
                                onClick={() => fileInputRef.current && fileInputRef.current.click()}
                                title="Upload custom photo"
                            >
                                <i className="fa-solid fa-camera"></i>
                            </button>
                        </div>

                        <input
                            type="file"
                            ref={fileInputRef}
                            onChange={handleFileChange}
                            accept="image/*"
                            style={{ display: 'none' }}
                        />

                        <p className="avatar-hint">PNG, JPG up to 2MB. Click the camera icon to upload.</p>
                    </div>

                    <div className="presets-section">
                        <label>Or choose an avatar badge</label>
                        <div className="presets-grid">
                            {PRESET_AVATARS.map((p) => (
                                <button
                                    key={p.id}
                                    type="button"
                                    className={`preset-chip ${selectedPreset === p.icon ? 'active' : ''}`}
                                    onClick={() => handleSelectPreset(p)}
                                >
                                    <span className="preset-icon">{p.icon}</span>
                                    <span className="preset-text">{p.label}</span>
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Display Name</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Your full name"
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Title / Role</label>
                        <input
                            type="text"
                            value={tagline}
                            onChange={(e) => setTagline(e.target.value)}
                            placeholder="e.g. Analyst, Founder, Student"
                        />
                    </div>

                    {statusMsg && <p className="status-msg">{statusMsg}</p>}

                    <div className="modal-actions">
                        <button type="button" className="btn-cancel" onClick={onClose}>
                            Cancel
                        </button>
                        <button type="submit" className="btn-save">
                            Save Changes
                        </button>
                    </div>
                </form>
            </ModalCard>
        </ModalBackdrop>,
        document.body
    )
}

const ModalBackdrop = styled.div`
    position: fixed;
    inset: 0;
    background: rgba(15, 23, 42, 0.55);
    backdrop-filter: blur(4px);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 999999;
`;

const ModalCard = styled.div`
    width: 92%;
    max-width: 440px;
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg);
    box-shadow: 0 20px 45px rgba(15, 23, 42, 0.25);
    padding: 1.5rem;
    color: var(--text-title);

    .modal-header {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        padding-bottom: 1rem;
        margin-bottom: 1.25rem;
        border-bottom: 1px solid var(--border-color);

        h2 {
            font-size: 1.1rem;
            font-weight: 700;
            color: var(--text-title);
        }

        p {
            font-size: 0.8rem;
            color: var(--text-muted);
            margin-top: 0.15rem;
        }

        .close-btn {
            background: transparent;
            border: none;
            font-size: 1rem;
            color: var(--text-muted);
            cursor: pointer;
            padding: 0.3rem 0.45rem;
            border-radius: 6px;
            &:hover {
                color: var(--text-title);
                background: var(--bg-card-inner);
            }
        }
    }

    form {
        display: flex;
        flex-direction: column;
        gap: 1rem;
    }

    .avatar-section {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 0.5rem;

        .avatar-preview-wrapper {
            position: relative;
            width: 80px;
            height: 80px;

            .avatar-img {
                width: 100%;
                height: 100%;
                border-radius: 50%;
                object-fit: cover;
                border: 2px solid var(--color-accent-border);
            }

            .emoji-avatar {
                width: 100%;
                height: 100%;
                border-radius: 50%;
                background: var(--color-accent-soft);
                border: 2px solid var(--color-accent-border);
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 2.3rem;
            }

            .upload-badge {
                position: absolute;
                bottom: 0;
                right: 0;
                width: 28px;
                height: 28px;
                border-radius: 50%;
                background: var(--color-accent);
                color: #fff;
                border: 2px solid var(--bg-card);
                display: flex;
                align-items: center;
                justify-content: center;
                cursor: pointer;
                font-size: 0.72rem;
                &:hover {
                    background: var(--color-accent-hover);
                }
            }
        }

        .avatar-hint {
            font-size: 0.75rem;
            color: var(--text-muted);
        }
    }

    .presets-section {
        label {
            font-size: 0.78rem;
            font-weight: 600;
            color: var(--text-body);
            margin-bottom: 0.4rem;
            display: block;
        }
        .presets-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 0.45rem;

            .preset-chip {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 0.35rem;
                background: var(--bg-card-inner);
                border: 1px solid var(--border-color);
                border-radius: var(--radius-md);
                padding: 0.42rem 0.5rem;
                cursor: pointer;
                font-size: 0.78rem;
                color: var(--text-body);
                font-weight: 600;

                &:hover {
                    border-color: var(--color-accent);
                    color: var(--color-accent);
                }

                &.active {
                    border-color: var(--color-accent);
                    background: var(--color-accent-soft);
                    color: var(--color-accent);
                }
            }
        }
    }

    .form-group {
        display: flex;
        flex-direction: column;
        gap: 0.3rem;

        label {
            font-size: 0.78rem;
            font-weight: 600;
            color: var(--text-body);
        }

        input {
            width: 100%;
            padding: 0.58rem 0.85rem;
            border-radius: var(--radius-md);
            border: 1px solid var(--input-border);
            background: var(--bg-input);
            outline: none;
            font-size: 0.875rem;
            color: var(--input-text);

            &:focus {
                border-color: var(--color-accent);
                box-shadow: 0 0 0 3px var(--color-accent-soft);
            }
        }
    }

    .status-msg {
        font-size: 0.82rem;
        color: var(--color-green);
        font-weight: 600;
        text-align: center;
    }

    .modal-actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.6rem;
        padding-top: 0.75rem;
        border-top: 1px solid var(--border-color);

        button {
            padding: 0.58rem 1.15rem;
            border-radius: var(--radius-md);
            font-size: 0.85rem;
            font-weight: 600;
            cursor: pointer;
        }

        .btn-cancel {
            background: var(--bg-card);
            border: 1px solid var(--border-color);
            color: var(--text-body);
            &:hover {
                background: var(--bg-card-inner);
            }
        }

        .btn-save {
            background: var(--color-accent);
            border: none;
            color: #fff;
            &:hover {
                background: var(--color-accent-hover);
            }
        }
    }
`;

export default ProfileModal;
