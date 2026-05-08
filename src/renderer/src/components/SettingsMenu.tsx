import { useEffect, useRef, useState } from "react";

import type { TaskList } from "../types";

async function tryNotify(): Promise<void> {
  if (window.taskdesk?.notify) {
    await window.taskdesk.notify({ title: "TaskDesk", body: "通知通道正常。" });

    return;
  }

  if (!("Notification" in window)) return;

  const perm = await Notification.requestPermission();

  if (perm === "granted") {
    new Notification("TaskDesk", { body: "浏览器通知已授权。" });
  }
}

type Props = {
  lists: TaskList[];

  activeListId: string | null;

  onSelectList: (id: string) => void;

  onAddList: (name: string) => string;

  onRenameList: (id: string, name: string) => void;

  onRemoveList: (id: string) => void;

  dockTop: boolean;

  onToggleDock: () => void;

  open: boolean;

  onOpenChange: (open: boolean) => void;

  /** 贴边 8px 细条内：先展开窗口再显示面板，避免被裁切 */
  dockStripMode?: boolean;
};

export default function SettingsMenu({
  lists,

  activeListId,

  onSelectList,

  onAddList,

  onRenameList,

  onRemoveList,

  dockTop,

  onToggleDock,

  open,

  onOpenChange,

  dockStripMode = false,
}: Props): JSX.Element {
  const [newName, setNewName] = useState("");

  const [renameId, setRenameId] = useState<string | null>(null);

  const [renameVal, setRenameVal] = useState("");

  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onDoc(e: MouseEvent): void {
      if (!rootRef.current?.contains(e.target as Node)) onOpenChange(false);
    }

    document.addEventListener("mousedown", onDoc);

    return () => document.removeEventListener("mousedown", onDoc);
  }, [open]);

  function submitNew(e: React.FormEvent): void {
    e.preventDefault();

    const n = newName.trim();

    if (!n) return;

    const id = onAddList(n);

    onSelectList(id);

    setNewName("");
  }

  function toggleMenu(): void {
    if (open) {
      onOpenChange(false);

      return;
    }

    void (async () => {
      if (dockStripMode && window.taskdesk?.expandDockIfCollapsed) {
        await window.taskdesk.expandDockIfCollapsed();
      }

      onOpenChange(true);
    })();
  }

  return (
    <div
      className={`settings-wrap ${dockStripMode ? "settings-wrap--strip" : ""}`}
      ref={rootRef}
    >
      <button
        type="button"
        className={`settings-trigger ${dockStripMode ? "settings-trigger--strip" : ""}`}
        aria-expanded={open}
        aria-haspopup="true"
        title="设置"
        onClick={toggleMenu}
      >
        ⋮
      </button>

      {open ? (
        <div className="settings-panel" role="menu">
          <div className="settings-section">
            <p className="settings-label">当前列表</p>

            <select
              className="settings-select"
              value={activeListId ?? ""}
              onChange={(e) => onSelectList(e.target.value)}
            >
              {lists.length === 0 ? <option value="">（无列表）</option> : null}

              {lists.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>

            <form onSubmit={submitNew} className="settings-new-list">
              <input
                placeholder="新建列表名称"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />

              <button type="submit" className="btn btn-primary btn-sm">
                新建
              </button>
            </form>

            <div className="settings-list-rows">
              {lists.map((l) => (
                <div key={l.id} className="settings-list-row">
                  {renameId === l.id ? (
                    <input
                      className="settings-rename-input"
                      value={renameVal}
                      onChange={(e) => setRenameVal(e.target.value)}
                      onBlur={() => {
                        onRenameList(l.id, renameVal.trim() || l.name);

                        setRenameId(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          onRenameList(l.id, renameVal.trim() || l.name);

                          setRenameId(null);
                        }
                      }}
                      autoFocus
                    />
                  ) : (
                    <>
                      <span className="settings-list-name">{l.name}</span>

                      <button
                        type="button"
                        className="settings-link"
                        onClick={() => {
                          setRenameId(l.id);

                          setRenameVal(l.name);
                        }}
                      >
                        重命名
                      </button>

                      <button
                        type="button"
                        className="settings-link danger"
                        onClick={() => {
                          if (
                            window.confirm(
                              `删除列表「${l.name}」及其全部任务？`,
                            )
                          )
                            onRemoveList(l.id);
                        }}
                      >
                        删除
                      </button>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="settings-section">
            <p className="settings-label">窗口与通知</p>

            <button
              type="button"
              className="settings-row-btn"
              onClick={() => {
                onToggleDock();

                onOpenChange(false);
              }}
            >
              {dockTop ? "关闭贴顶边缘栏" : "开启贴顶边缘栏"}
            </button>

            <button
              type="button"
              className="settings-row-btn"
              onClick={() => void tryNotify()}
            >
              测试系统通知
            </button>
          </div>

          <p className="settings-hint muted small">
            将窗口拖到屏幕顶部并停留约 0.5 秒可自动贴边收起；收起后仅当鼠标移到顶端「细条」对应区域才会展开（与
            QQ 类似，不是整条屏幕顶边）。展开后指针下移超过约 100px 且移出窗口区域则收回细条（仍在窗口内不会误收）。收起时可直接点细条左侧
            ⋮，会先展开窗口再打开菜单。
          </p>

          <p className="settings-hint muted small">
            今日到期且为高/紧急优先级的任务，每分钟检查并提醒一次。
          </p>
        </div>
      ) : null}
    </div>
  );
}
