import React, { useState } from 'react'
import styled from 'styled-components'
import DatePicker from 'react-datepicker'
import 'react-datepicker/dist/react-datepicker.css'
import { useGlobalContext } from '../../context/globalContext'
import { plus } from '../../utils/icons'

const ExpenseForm = () => {
    const { addExpense, error, setError, currency } = useGlobalContext()
    const [inputState, setInputState] = useState({
        title: '',
        amount: '',
        date: '',
        category: '',
        description: '',
    })
    const { title, amount, date, category, description } = inputState;

    const handleInput = name => e => {
        setInputState({ ...inputState, [name]: e.target.value })
        setError('')
    }

    const handleSubmit = e => {
        e.preventDefault()
        addExpense(inputState)
        setInputState({
            title: '',
            amount: '',
            date: '',
            category: '',
            description: '',
        })
    }

    return (
        <ExpenseFormStyled onSubmit={handleSubmit}>
            <div className="form-heading">
                <h3>Add Expense</h3>
                <p>Enter transaction details manually</p>
            </div>

            {error && <p className='error'>{error}</p>}

            <div className="input-control">
                <label>Title</label>
                <input
                    type='text'
                    value={title}
                    name='title'
                    placeholder='e.g. Groceries, Electric Bill'
                    onChange={handleInput('title')}
                    required
                />
            </div>

            <div className="input-control">
                <label>Amount ({currency})</label>
                <input
                    value={amount}
                    type='number'
                    name='amount'
                    placeholder='0.00'
                    onChange={handleInput('amount')}
                    required
                />
            </div>

            <div className="input-control">
                <label>Date</label>
                <div className="datepicker-wrapper">
                    <DatePicker
                        id='date'
                        placeholderText='Select date'
                        selected={date}
                        dateFormat='dd/MM/yyyy'
                        onChange={(date) => setInputState({ ...inputState, date })}
                        required
                    />
                </div>
            </div>

            <div className="input-control">
                <label>Category</label>
                <select required value={category} name='category' id='category' onChange={handleInput('category')}>
                    <option value="" disabled>Select category</option>
                    <option value="rent">Rent / Housing</option>
                    <option value="fuel">Fuel & Transport</option>
                    <option value="utilities">Utilities & Bills</option>
                    <option value="maintenance">Vehicle & Maintenance</option>
                    <option value="education">Education</option>
                    <option value="groceries">Groceries</option>
                    <option value="health">Health & Medical</option>
                    <option value="subscriptions">Subscriptions</option>
                    <option value="takeaways">Takeaways & Dining</option>
                    <option value="clothing">Clothing & Shopping</option>
                    <option value="travelling">Travelling & Transit</option>
                    <option value="other">Other</option>
                </select>
            </div>

            <div className="input-control">
                <label>Description</label>
                <textarea
                    name='description'
                    value={description}
                    placeholder='Optional notes'
                    id='description'
                    rows='3'
                    onChange={handleInput('description')}
                />
            </div>

            <button type="submit" className="submit-btn">
                {plus} Save Expense
            </button>
        </ExpenseFormStyled>
    )
}

const ExpenseFormStyled = styled.form`
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
    background: var(--bg-card);
    border: 1px solid var(--border-color);
    border-radius: var(--radius-lg);
    padding: 1.25rem;
    box-shadow: var(--card-shadow);

    .form-heading {
        padding-bottom: 0.75rem;
        border-bottom: 1px solid var(--border-subtle);
        h3 {
            font-size: 0.98rem;
            font-weight: 600;
            color: var(--text-title);
        }
        p {
            font-size: 0.78rem;
            color: var(--text-muted);
            margin-top: 0.1rem;
        }
    }

    .input-control {
        display: flex;
        flex-direction: column;
        gap: 0.3rem;

        label {
            font-size: 0.76rem;
            font-weight: 600;
            color: var(--text-body);
        }

        input, textarea, select {
            font-size: 0.86rem;
            outline: none;
            padding: 0.56rem 0.78rem;
            border-radius: var(--radius-md);
            border: 1px solid var(--input-border);
            background: var(--bg-input);
            color: var(--input-text);
            width: 100%;
            resize: vertical;
            transition: border-color 0.15s ease, box-shadow 0.15s ease;

            &::placeholder { color: var(--text-muted); }

            &:focus {
                border-color: var(--color-accent);
                box-shadow: 0 0 0 3px var(--color-accent-soft);
            }
        }

        .datepicker-wrapper .react-datepicker-wrapper {
            width: 100%;
        }
    }

    .submit-btn {
        margin-top: 0.25rem;
        width: 100%;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 0.45rem;
        padding: 0.65rem 1rem;
        border-radius: var(--radius-md);
        border: none;
        background: var(--color-accent);
        color: #ffffff;
        font-size: 0.86rem;
        font-weight: 600;
        cursor: pointer;
        transition: background-color 0.15s ease;

        &:hover {
            background: var(--color-accent-hover);
        }
    }
`;

export default ExpenseForm;
