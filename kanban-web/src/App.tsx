import { useCallback, useEffect, useState } from 'react'
import type { DragEvent, FormEvent } from 'react'
import './App.css'
import { CardModal } from './CardModal'
import { CloseIcon, LogoIcon } from './icons'
import { MAX_COLUMNS, newCard, uid } from './types'
import type { Card, Column } from './types'

const STORAGE_KEY = 'kanban-state'

// Fills in fields added after the first version so older saved boards still load.
function loadColumns(): Column[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]') as Column[]
    return raw.map((col) => ({
      ...col,
      cards: col.cards.map((c) => ({ ...newCard(c.text), ...c })),
    }))
  } catch {
    return []
  }
}

function CardMeta({ card }: { card: Card }) {
  const done = card.list.filter((i) => i.done).length
  if (!card.desc && !card.list.length && !card.comments.length) return null
  return (
    <div className="meta">
      {card.desc && <span className="m">Description</span>}
      {card.list.length > 0 && (
        <span className={`m${done === card.list.length ? ' ok' : ''}`}>
          {done}/{card.list.length} tasks
        </span>
      )}
      {card.comments.length > 0 && (
        <span className="m">
          {card.comments.length} {card.comments.length === 1 ? 'comment' : 'comments'}
        </span>
      )}
    </div>
  )
}

function App() {
  const [columns, setColumns] = useState<Column[]>(loadColumns)
  const [newColumn, setNewColumn] = useState('')
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [overColumn, setOverColumn] = useState<string | null>(null)
  const [openCardId, setOpenCardId] = useState<string | null>(null)
  const [theme, setTheme] = useState<'light' | 'dark' | null>(null)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(columns))
    } catch {
      // storage unavailable; board still works in memory
    }
  }, [columns])

  useEffect(() => {
    if (theme) document.documentElement.dataset.theme = theme
  }, [theme])

  const full = columns.length >= MAX_COLUMNS
  const totalCards = columns.reduce((n, c) => n + c.cards.length, 0)
  const closeModal = useCallback(() => setOpenCardId(null), [])

  const openCol = columns.find((c) => c.cards.some((k) => k.id === openCardId))
  const openCard = openCol?.cards.find((k) => k.id === openCardId)

  function toggleTheme() {
    const dark = theme
      ? theme === 'dark'
      : window.matchMedia('(prefers-color-scheme: dark)').matches
    setTheme(dark ? 'light' : 'dark')
  }

  function addColumn(e: FormEvent) {
    e.preventDefault()
    const name = newColumn.trim()
    if (!name || full) return
    setColumns((cols) => [...cols, { id: uid(), name, cards: [] }])
    setNewColumn('')
  }

  function deleteColumn(col: Column) {
    if (col.cards.length && !confirm(`Delete "${col.name}" and its ${col.cards.length} card(s)?`)) return
    setColumns((cols) => cols.filter((c) => c.id !== col.id))
  }

  function addCard(colId: string, text: string) {
    setColumns((cols) =>
      cols.map((c) => (c.id === colId ? { ...c, cards: [...c.cards, newCard(text)] } : c)),
    )
  }

  function updateCard(card: Card) {
    setColumns((cols) =>
      cols.map((c) => ({ ...c, cards: c.cards.map((k) => (k.id === card.id ? card : k)) })),
    )
  }

  function deleteCard(cardId: string) {
    setColumns((cols) => cols.map((c) => ({ ...c, cards: c.cards.filter((k) => k.id !== cardId) })))
  }

  function moveCard(cardId: string, targetColId: string, index: number) {
    setColumns((cols) => {
      let card: Card | undefined
      const without = cols.map((c) => {
        const found = c.cards.find((x) => x.id === cardId)
        if (!found) return c
        card = found
        return { ...c, cards: c.cards.filter((x) => x.id !== cardId) }
      })
      if (!card) return cols
      return without.map((c) => {
        if (c.id !== targetColId) return c
        const cards = [...c.cards]
        cards.splice(Math.min(index, cards.length), 0, card!)
        return { ...c, cards }
      })
    })
  }

  function onDrop(e: DragEvent<HTMLElement>, colId: string) {
    e.preventDefault()
    setOverColumn(null)
    if (!draggedId) return
    // insert before the first card whose midpoint is below the drop point
    const nodes = [...e.currentTarget.querySelectorAll<HTMLElement>('[data-card-id]')].filter(
      (n) => n.dataset.cardId !== draggedId,
    )
    let index = nodes.findIndex((n) => {
      const r = n.getBoundingClientRect()
      return e.clientY < r.top + r.height / 2
    })
    if (index === -1) index = nodes.length
    moveCard(draggedId, colId, index)
    setDraggedId(null)
  }

  return (
    <>
      <header className="bar">
        <div className="bar-in">
          <div className="logo">
            <LogoIcon />
            <span>
              Kanban<b>.</b>
            </span>
          </div>
          <button className="pill theme" onClick={toggleTheme} aria-label="Toggle theme" title="Toggle theme">
            ◐
          </button>
        </div>
      </header>

      <main>
        <div className="toolbar">
          <form className="field" onSubmit={addColumn}>
            <input
              className="input"
              value={newColumn}
              onChange={(e) => setNewColumn(e.target.value)}
              placeholder={full ? 'Column limit reached' : 'New column name'}
              aria-label="New column name"
              maxLength={40}
              autoComplete="off"
              disabled={full}
            />
            <button className="btn" type="submit" disabled={full || !newColumn.trim()}>
              Add column
            </button>
          </form>
          <div className="count">
            <b>
              {columns.length}/{MAX_COLUMNS}
            </b>{' '}
            columns · <b>{totalCards}</b> cards
          </div>
        </div>

        <div className="board">
          {columns.map((col) => (
            <section
              key={col.id}
              className={`col${overColumn === col.id ? ' over' : ''}`}
              onDragOver={(e) => {
                if (!draggedId) return
                e.preventDefault()
                setOverColumn(col.id)
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setOverColumn(null)
              }}
              onDrop={(e) => onDrop(e, col.id)}
            >
              <div className="col-head">
                <h2>{col.name}</h2>
                <span className="badge">{col.cards.length}</span>
                <button className="x" aria-label={`Delete column ${col.name}`} onClick={() => deleteColumn(col)}>
                  <CloseIcon />
                </button>
              </div>

              <div className="cards">
                {col.cards.length === 0 && <div className="empty">Drop a card here</div>}
                {col.cards.map((card) => (
                  <article
                    key={card.id}
                    data-card-id={card.id}
                    className={`card${draggedId === card.id ? ' drag' : ''}`}
                    draggable
                    tabIndex={0}
                    role="button"
                    aria-label={`Open card ${card.text}`}
                    onClick={() => setOpenCardId(card.id)}
                    onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && setOpenCardId(card.id)}
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = 'move'
                      e.dataTransfer.setData('text/plain', card.id)
                      setDraggedId(card.id)
                    }}
                    onDragEnd={() => {
                      setDraggedId(null)
                      setOverColumn(null)
                    }}
                  >
                    <div className="cb">
                      <p>{card.text}</p>
                      <CardMeta card={card} />
                    </div>
                    <button
                      className="x"
                      aria-label="Delete card"
                      onClick={(e) => {
                        e.stopPropagation()
                        deleteCard(card.id)
                      }}
                    >
                      <CloseIcon />
                    </button>
                  </article>
                ))}
              </div>

              <AddCard onAdd={(text) => addCard(col.id, text)} />
            </section>
          ))}
        </div>
      </main>

      {openCard && openCol && (
        <CardModal card={openCard} columnName={openCol.name} onChange={updateCard} onClose={closeModal} />
      )}
    </>
  )
}

function AddCard({ onAdd }: { onAdd: (text: string) => void }) {
  const [text, setText] = useState('')

  function submit(e: FormEvent) {
    e.preventDefault()
    const value = text.trim()
    if (!value) return
    onAdd(value)
    setText('')
  }

  return (
    <form className="add" onSubmit={submit}>
      <textarea
        className="input"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            e.currentTarget.form?.requestSubmit()
          }
        }}
        placeholder="Card description…"
        aria-label="Card description"
      />
      <button className="btn" type="submit" disabled={!text.trim()}>
        Add card
      </button>
    </form>
  )
}

export default App
