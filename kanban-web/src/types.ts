export type ChecklistItem = { id: string; text: string; done: boolean }
export type Comment = { id: string; text: string; at: string }
export type Card = {
  id: string
  text: string
  desc: string
  list: ChecklistItem[]
  comments: Comment[]
}
export type Column = { id: string; name: string; cards: Card[] }

export const MAX_COLUMNS = 5

export const uid = () => Math.random().toString(36).slice(2, 10)

export const newCard = (text: string): Card => ({ id: uid(), text, desc: '', list: [], comments: [] })
