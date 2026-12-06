import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { CloseIcon } from './icons'
import type { Card } from './types'
import { uid } from './types'

type Props = {
  card: Card
  columnName: string
  onChange: (card: Card) => void
  onClose: () => void
}

const MAX_ITEMS = 3

export function CardModal({ card, columnName, onChange, onClose }: Props) {
  const [item, setItem] = useState('')
  const [comment, setComment] = useState('')

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  const full = card.list.length >= MAX_ITEMS
  const done = card.list.filter((i) => i.done).length
  const update = (patch: Partial<Card>) => onChange({ ...card, ...patch })

  function addItem(e: FormEvent) {
    e.preventDefault()
    const text = item.trim()
    if (!text || full) return
    update({ list: [...card.list, { id: uid(), text, done: false }] })
    setItem('')
  }

  function addComment(e: FormEvent) {
    e.preventDefault()
    const text = comment.trim()
    if (!text) return
    update({ comments: [...card.comments, { id: uid(), text, at: new Date().toISOString() }] })
    setComment('')
  }

  return (
    <div className="overlay" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="Card details">
        <div className="sh-head">
          <span className="crumb">{columnName} / Card</span>
          <button className="x" onClick={onClose} aria-label="Close">
            <CloseIcon />
          </button>
        </div>

        <input
          className="input title"
          value={card.text}
          onChange={(e) => update({ text: e.target.value })}
          onBlur={() => !card.text.trim() && update({ text: 'Untitled' })}
          aria-label="Card title"
          autoFocus
        />

        <section>
          <h3>Description</h3>
          <textarea
            className="input"
            value={card.desc}
            onChange={(e) => update({ desc: e.target.value })}
            placeholder="Add a more detailed description…"
            aria-label="Description"
          />
        </section>

        <section>
          <h3>
            Checklist <span className="badge">{card.list.length ? `${done}/${card.list.length}` : '0'}</span>
          </h3>
          <div className="prog">
            <i style={{ width: `${card.list.length ? (done / card.list.length) * 100 : 0}%` }} />
          </div>
          <ul className="chk">
            {card.list.map((i) => (
              <li key={i.id} className={i.done ? 'done' : ''}>
                <label>
                  <input
                    type="checkbox"
                    checked={i.done}
                    onChange={(e) =>
                      update({ list: card.list.map((x) => (x.id === i.id ? { ...x, done: e.target.checked } : x)) })
                    }
                  />
                  <span>{i.text}</span>
                </label>
                <button
                  className="x"
                  aria-label="Delete item"
                  onClick={() => update({ list: card.list.filter((x) => x.id !== i.id) })}
                >
                  <CloseIcon />
                </button>
              </li>
            ))}
          </ul>
          <form className="row" onSubmit={addItem}>
            <input
              className="input"
              value={item}
              onChange={(e) => setItem(e.target.value)}
              placeholder={full ? 'Checklist is full' : 'Add an item'}
              aria-label="New checklist item"
              disabled={full}
            />
            <button className="btn ghost" type="submit" disabled={full || !item.trim()}>
              Add
            </button>
          </form>
          {full && <p className="hint">Limit of {MAX_ITEMS} checklist items reached.</p>}
        </section>

        <section>
          <h3>
            Comments <span className="badge">{card.comments.length}</span>
          </h3>
          <form onSubmit={addComment} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <textarea
              className="input"
              style={{ minHeight: 72 }}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                  e.preventDefault()
                  e.currentTarget.form?.requestSubmit()
                }
              }}
              placeholder="Write a comment…"
              aria-label="New comment"
            />
            <div className="row end">
              <span className="hint">Text only · Ctrl/⌘ + Enter to send</span>
              <button className="btn" type="submit" disabled={!comment.trim()}>
                Comment
              </button>
            </div>
          </form>
          <ul className="coms">
            {card.comments.length === 0 && <li className="none">No comments yet.</li>}
            {[...card.comments].reverse().map((c) => (
              <li key={c.id} className="com">
                <div className="com-top">
                  <span>{new Date(c.at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
                  <button
                    className="x"
                    aria-label="Delete comment"
                    onClick={() => update({ comments: card.comments.filter((x) => x.id !== c.id) })}
                  >
                    <CloseIcon />
                  </button>
                </div>
                <p>{c.text}</p>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  )
}
