import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { FileText, MoreHorizontal, Trash2, Loader2 } from "lucide-react";
import { useWorkspace } from "../../context/WorkspaceContext";

/**
 * Shows the PDFs the AI remembers. They are saved permanently (per user) and
 * searched automatically in every chat.
 *  - Click a PDF's name: narrow document searches to that file.
 *  - Click its "⋯" menu -> Delete: remove it from memory, but only after an
 *    explicit confirmation (the dialog's default button is Cancel).
 */
export function DocumentPanel() {
  const { documents, selectedDocIds, toggleDocument, removeDocument } = useWorkspace();
  const [menu, setMenu] = useState(null); // { doc, top, left }
  const [confirming, setConfirming] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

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

  if (!documents.length) return null;

  const openMenu = (e, doc) => {
    e.stopPropagation();
    const r = e.currentTarget.getBoundingClientRect();
    setMenu({ doc, top: r.bottom + 4, left: Math.max(8, r.right - 190) });
  };

  const confirmDelete = async () => {
    if (!confirming) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await removeDocument(confirming.id);
      setConfirming(null);
    } catch (err) {
      setDeleteError(err?.response?.data?.detail || "Could not delete this PDF. Please try again.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="flex flex-wrap items-center gap-2 mb-2 px-1">
        <span className="text-[11px] text-ink-muted">Remembered PDFs:</span>
        {documents.map((d) => {
          const active = selectedDocIds.includes(d.id);
          return (
            <span
              key={d.id}
              className={`flex items-center rounded-full border text-xs transition-colors ${
                active ? "bg-accent text-white border-accent" : "bg-card text-ink border-border hover:bg-highlight/50"
              }`}
            >
              <button
                type="button"
                onClick={() => toggleDocument(d.id)}
                title={`${d.page_count} pages · click to ${active ? "stop focusing on" : "focus on"} this file`}
                className="flex items-center gap-1.5 pl-2.5 pr-1 py-1"
              >
                <FileText className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
                <span className="max-w-[180px] truncate">{d.filename}</span>
              </button>
              <button
                type="button"
                aria-label={`Options for ${d.filename}`}
                title="Options"
                onClick={(e) => openMenu(e, d)}
                className="mr-1 w-6 h-6 flex items-center justify-center rounded-full hover:bg-black/10"
              >
                <MoreHorizontal className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            </span>
          );
        })}
      </div>

      {menu &&
        createPortal(
          <>
            <div className="fixed inset-0 z-[65]" onClick={() => setMenu(null)} />
            <div
              className="fixed z-[70] w-[190px] rounded-xl border border-border bg-card shadow-lg py-1"
              style={{ top: menu.top, left: menu.left }}
            >
              <button
                type="button"
                onClick={() => { setConfirming(menu.doc); setMenu(null); }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
              >
                <Trash2 className="w-4 h-4" strokeWidth={1.75} />
                Delete from memory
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
              <h3 className="text-base font-semibold text-ink mb-2">Delete PDF from memory?</h3>
              <p className="text-sm text-ink mb-2 break-words">
                <span className="font-medium">“{confirming.filename}”</span>
              </p>
              <p className="text-sm text-ink-muted mb-1">
                The AI will forget this document and can no longer answer questions from it.
                This can’t be undone — you would need to upload the PDF again.
              </p>
              <p className="text-xs text-ink-muted mb-4">Your chats are not affected.</p>
              {deleteError && <p className="text-xs text-red-600 mb-3">⚠️ {deleteError}</p>}
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  autoFocus
                  onClick={closeAll}
                  disabled={deleting}
                  className="px-4 py-2 rounded-xl text-sm font-medium border border-border text-ink hover:bg-highlight/50 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmDelete}
                  disabled={deleting}
                  className="px-4 py-2 rounded-xl text-sm font-semibold bg-red-600 text-white hover:bg-red-700 disabled:opacity-60 flex items-center gap-2"
                >
                  {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                  Delete PDF
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
