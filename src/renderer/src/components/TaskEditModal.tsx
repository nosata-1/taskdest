import { useEffect, useState } from 'react'
import type { Difficulty, Priority, Task } from '../types'

const difficultyLabel: Record<Difficulty, string> = {
  easy: '简单',
  medium: '中等',
  hard: '困难'
}

const priorityLabel: Record<Priority, string> = {
  low: '低',
  normal: '普通',
  high: '高',
  urgent: '紧急'
}

type Props = {
  task: Task
  listName: string
  onSave: (patch: Partial<Task>) => void
  onClose: () => void
  onDelete: () => void
}

export default function TaskEditModal({ task, listName, onSave, onClose, onDelete }: Props): JSX.Element {
  const [title, setTitle] = useState(task.title)
  const [note, setNote] = useState(task.note)
  const [difficulty, setDifficulty] = useState<Difficulty>(task.difficulty)
  const [priority, setPriority] = useState<Priority>(task.priority)
  const [dueDate, setDueDate] = useState(task.dueDate ?? '')
  const [scheduledDate, setScheduledDate] = useState(task.scheduledDate ?? '')
  const [isDaily, setIsDaily] = useState(task.isDaily)
  const [completed, setCompleted] = useState(task.completed)
  const [focusTarget, setFocusTarget] = useState(() =>
    task.focusTargetMinutes != null ? String(task.focusTargetMinutes) : ''
  )

  useEffect(() => {
    setTitle(task.title)
    setNote(task.note)
    setDifficulty(task.difficulty)
    setPriority(task.priority)
    setDueDate(task.dueDate ?? '')
    setScheduledDate(task.scheduledDate ?? '')
    setIsDaily(task.isDaily)
    setCompleted(task.completed)
    setFocusTarget(task.focusTargetMinutes != null ? String(task.focusTargetMinutes) : '')
  }, [task])

  function handleSave(e: React.FormEvent): void {
    e.preventDefault()
    const t = title.trim()
    if (!t) return
    const ft = focusTarget.trim()
    const focusTargetMinutes =
      ft === '' ? null : Math.min(120, Math.max(5, Math.floor(Number(ft)) || 25))

    onSave({
      title: t,
      note: note.trim(),
      difficulty,
      priority,
      dueDate: dueDate || null,
      dueTime: dueDate ? (task.dueTime ?? null) : null,
      scheduledDate: scheduledDate || null,
      scheduledTime: scheduledDate ? (task.scheduledTime ?? null) : null,
      isDaily,
      completed,
      focusTargetMinutes
    })
    onClose()
  }

  return (
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="task-edit-title" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2 id="task-edit-title" className="modal-title">
            编辑任务
          </h2>
          <p className="modal-sub">所属列表：{listName}</p>
        </div>
        <form onSubmit={handleSave}>
          <div className="modal-body">
            <label className="field-label">标题</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />

            <label className="field-label">备注</label>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} />

            <div className="row" style={{ marginTop: 8 }}>
              <label className="field-label" style={{ flex: '1 1 160px' }}>
                难度
                <select value={difficulty} onChange={(e) => setDifficulty(e.target.value as Difficulty)}>
                  {(Object.keys(difficultyLabel) as Difficulty[]).map((k) => (
                    <option key={k} value={k}>
                      {difficultyLabel[k]}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field-label" style={{ flex: '1 1 160px' }}>
                优先级
                <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
                  {(Object.keys(priorityLabel) as Priority[]).map((k) => (
                    <option key={k} value={k}>
                      {priorityLabel[k]}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="row" style={{ marginTop: 8 }}>
              <label className="field-label" style={{ flex: '1 1 200px' }}>
                计划日（日历联动）
                <input type="date" value={scheduledDate} onChange={(e) => setScheduledDate(e.target.value)} />
              </label>
              <label className="field-label" style={{ flex: '1 1 200px' }}>
                截止日期
                <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
              </label>
            </div>

            <label className="field-label">
              番茄目标时长（分钟，留空则默认 25）
              <input
                type="number"
                min={5}
                max={120}
                placeholder="25"
                value={focusTarget}
                onChange={(e) => setFocusTarget(e.target.value)}
              />
            </label>
            <p className="muted small" style={{ marginTop: 6 }}>
              已累计专注 {task.focusMinutesTotal} 分钟（完成番茄后自动累加）
            </p>

            <label className="check-row">
              <input type="checkbox" checked={isDaily} onChange={(e) => setIsDaily(e.target.checked)} />
              <span>每日任务（在日历的每一天都会列出）</span>
            </label>

            <label className="check-row">
              <input type="checkbox" checked={completed} onChange={(e) => setCompleted(e.target.checked)} />
              <span>标记为已完成</span>
            </label>
          </div>
          <div className="modal-foot">
            <button type="button" className="btn btn-ghost" onClick={onClose}>
              取消
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                if (window.confirm('确定删除该任务？')) onDelete()
              }}
            >
              删除
            </button>
            <button type="submit" className="btn btn-primary">
              保存
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
