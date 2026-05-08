import { useEffect, useRef } from 'react'
import type { Task } from '../types'

const NOTIFY_KEY = 'taskdesk.notifiedDue.v1'

function todayISO(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function loadNotified(): Record<string, string> {
  try {
    const raw = localStorage.getItem(NOTIFY_KEY)
    return raw ? (JSON.parse(raw) as Record<string, string>) : {}
  } catch {
    return {}
  }
}

function saveNotified(map: Record<string, string>): void {
  localStorage.setItem(NOTIFY_KEY, JSON.stringify(map))
}

async function showNotify(title: string, body: string): Promise<void> {
  if (window.taskdesk?.notify) {
    await window.taskdesk.notify({ title, body })
    return
  }
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, { body })
  }
}

export function useDueReminders(tasks: Task[]): void {
  const mapRef = useRef(loadNotified())

  useEffect(() => {
    const tick = (): void => {
      const today = todayISO()
      const dueToday = tasks.filter(
        (t) =>
          !t.completed &&
          t.dueDate === today &&
          (t.priority === 'high' || t.priority === 'urgent')
      )
      const map = { ...mapRef.current }
      let changed = false
      for (const t of dueToday) {
        const key = `${t.id}:${today}`
        if (map[key]) continue
        map[key] = today
        changed = true
        void showNotify('今日到期任务', `${t.title}（${t.priority === 'urgent' ? '紧急' : '高'}优先级）`)
      }
      if (changed) {
        mapRef.current = map
        saveNotified(map)
      }
    }

    tick()
    const id = window.setInterval(tick, 60_000)
    return () => window.clearInterval(id)
  }, [tasks])
}
