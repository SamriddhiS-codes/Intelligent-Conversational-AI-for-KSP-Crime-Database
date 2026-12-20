import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { Plus, MessageSquare, X, MoreHorizontal, Trash2, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { getConversations, deleteConversation } from "../../lib/api";
import { useWorkspace } from "../../context/WorkspaceContext";

function HistoryList({ onNavigate, conversations, setConversations, loadingList }) {
  const { t } = useTranslation();
  const { conversationId, reset, loadConversation } = useWorkspace();
  const [menu, setMenu] = useState(null); // { convo, top, left }
  const [confirming, setConfirming] = useState(null); // convo awaiting delete confirmation
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const openMenu = (e, convo) => {
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    setMenu({ convo, top: r.bottom + 4, left: Math.max(8, r.right - 160) });
  };

  const closeAll = () => {
    setMenu(null);
    if (!deleting) {
      setConfirming(null);
      setDeleteError(null);
    }
  };

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && closeAll();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deleting]);

  const confirmDelete = async () => {
    if (!confirming) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteConversation(confirming.id);
      setConversations((list) => list.filter((c) => c.id !== confirming.id));
      if (confirming.id === conversationId) reset(); // deleted the chat that is open
      setConfirming(null);
    } catch (err) {
      setDeleteError(err?.response?.data?.detail || "Could not delete this chat. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="p-3">
        <button
          onClick={() => { reset(); onNavigate?.(); }}
          className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl bg-accent text-white text-sm font-semibold hover:opacity-90 transition-opacity"
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          {t("workspace.newChat", { defaultValue: "New Chat" })}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-4">
        <p className="text-xs font-medium text-ink-muted uppercase tracking-wide px-2 mb-2">
          {t("workspace.historyLabel", { defaultValue: "History" })}
        </p>

        {loadingList && (
          <p className="text-xs text-ink-muted px-2">
            {t("workspace.loadingHistory", { defaultValue: "Loading..." })}
          </p>
        )}

        {!loadingList && conversations.length === 0 && (
          <p className="text-xs text-ink-muted px-2">
            {t("workspace.noHistory", { defaultValue: "No past conversations yet." })}
          </p>
        )}

        <div className="flex flex-col gap-0.5">
          {conversations.map((c) => {
            const active = c.id === conversationId;
            const menuOpen = menu?.convo.id === c.id;
            return (
              <div
                key={c.id}
                className={`group flex items-center rounded-lg transition-colors ${
                  active || menuOpen ? "bg-highlight" : "hover:bg-highlight/50"
                }`}
              >
                <button
                  onClick={() => { loadConversation(c.id); onNavigate?.(); }}
                  className={`flex-1 min-w-0 flex items-start gap-2 text-left pl-3 pr-1 py-2 text-sm ${
                    active ? "text-accent font-medium" : "text-ink-muted group-hover:text-ink"
                  }`}
                >
                  <MessageSquare className="w-4 h-4 shrink-0 mt-0.5" strokeWidth={1.75} />
                  <span className="truncate">{c.title || "Untitled"}</span>
                </button>
                <button
                  type="button"
                  aria-label="Chat options"
                  title="Chat options"
                  onClick={(e) => openMenu(e, c)}
                  className={`shrink-0 mr-1 w-7 h-7 flex items-center justify-center rounded-md text-ink-muted hover:text-ink hover:bg-black/5 transition-opacity focus:opacity-100 ${
                    menuOpen ? "opacity-100" : "opacity-100 md:opacity-0 md:group-hover:opacity-100"
                  }`}
                >
                  <MoreHorizontal className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {menu &&
        createPortal(
          <>
            <div className="fixed inset-0 z-[65]" onClick={() => setMenu(null)} />
            <div
              className="fixed z-[70] w-40 rounded-xl border border-border bg-card shadow-lg py-1"
              style={{ top: menu.top, left: menu.left }}
            >
              <button
                type="button"
                onClick={() => { setConfirming(menu.convo); setMenu(null); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                {t("workspace.deleteChat", { defaultValue: "Delete" })}
              </button>
            </div>
          </>,
          document.body
        )}

      {confirming &&
        createPortal(
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4">
            <div className="absolute inset-0 bg-black/40" onClick={closeAll} />
            <div
              role="dialog"
              aria-modal="true"
              className="relative w-full max-w-sm rounded-2xl bg-card border border-border shadow-xl p-5"
            >
              <h3 className="text-base font-semibold text-ink mb-1">
                {t("workspace.deleteChatTitle", { defaultValue: "Delete chat?" })}
              </h3>
              <p className="text-sm text-ink-muted mb-1">
                {t("workspace.deleteChatBody", {
                  defaultValue: "This will permanently delete",
                })}{" "}
                <span className="font-medium text-ink break-words">
                  “{confirming.title || "Untitled"}”
                </span>
                .
              </p>
              <p className="text-xs text-ink-muted mb-4">
                {t("workspace.deleteChatPdfNote", {
                  defaultValue: "Your saved PDFs are not affected.",
                })}
              </p>
              {deleteError && <p className="text-xs text-red-600 mb-3">⚠️ {deleteError}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={closeAll}
                  disabled={deleting}
                  className="px-4 py-2 rounded-xl text-sm font-medium border border-border text-ink hover:bg-highlight/50 disabled:opacity-50"
                >
                  {t("common.cancel", { defaultValue: "Cancel" })}
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={deleting}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-red-600 text-white hover:bg-red-700 disabled:opacity-60 flex items-center gap-2"
                >
                  {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                  {t("workspace.deleteChat", { defaultValue: "Delete" })}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

export function ChatHistorySidebar({ mobileOpen = false, onClose }) {
  // One shared list for the desktop sidebar and the mobile drawer, so a delete
  // in either place disappears from both.
  const { conversationId } = useWorkspace();
  const [conversations, setConversations] = useState([]);
  const [loadingList, setLoadingList] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await getConversations();
        if (!cancelled) setConversations(data);
      } catch {
        if (!cancelled) setConversations([]);
      } finally {
        if (!cancelled) setLoadingList(false);
      }
    })();
    return () => { cancelled = true; };
  }, [conversationId]);

  const listProps = { conversations, setConversations, loadingList };

  return (
    <>
      {/* Desktop: static sidebar, unchanged, hidden below md */}
      <aside className="hidden md:flex w-64 shrink-0 border-r border-border bg-bg-secondary flex-col">
        <HistoryList {...listProps} />
      </aside>

      {/* Mobile: off-canvas drawer */}
      <div
        className={`md:hidden fixed inset-0 z-50 transition-opacity ${
          mobileOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        aria-hidden={!mobileOpen}
      >
        <div className="absolute inset-0 bg-black/40" onClick={onClose} />
        <aside
          className={`absolute top-0 left-0 h-full w-64 bg-bg-secondary border-r border-border flex flex-col transition-transform duration-300 ease-out ${
            mobileOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-end px-3 pt-3">
            <button
              onClick={onClose}
              aria-label="Close history"
              className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-highlight/50 text-ink-muted"
            >
              <X className="w-4 h-4" strokeWidth={1.75} />
            </button>
          </div>
          <div className="flex-1 flex flex-col overflow-y-auto -mt-3">
            <HistoryList onNavigate={onClose} {...listProps} />
          </div>
        </aside>
      </div>
    </>
  );
}
