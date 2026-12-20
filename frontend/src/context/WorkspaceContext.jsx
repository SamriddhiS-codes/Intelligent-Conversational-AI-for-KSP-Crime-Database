import { createContext, useContext, useState, useCallback } from "react";
import { useEffect } from "react";
import { runQuery, getConversation, getDocuments, uploadDocument, deleteDocument } from "../lib/api";

const WorkspaceContext = createContext(null);

export function WorkspaceProvider({ children }) {
  const [history, setHistory] = useState([]);
  const [chatEntries, setChatEntries] = useState([]);
  const [workspace, setWorkspace] = useState(null);
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [conversationId, setConversationId] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [selectedDocIds, setSelectedDocIds] = useState([]); // empty = search all
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(null);

  const refreshDocuments = useCallback(async () => {
    try {
      setDocuments(await getDocuments());
    } catch {
      /* not logged in yet / backend down — ignore */
    }
  }, []);

  useEffect(() => {
    if (localStorage.getItem("ksp_token")) refreshDocuments();
  }, [refreshDocuments]);

  const upload = useCallback(
    async (file) => {
      setUploading(true);
      setUploadError(null);
      try {
        await uploadDocument(file);
        await refreshDocuments();
      } catch (err) {
        setUploadError(err?.response?.data?.detail || "Upload failed.");
      } finally {
        setUploading(false);
      }
    },
    [refreshDocuments]
  );

  const removeDocument = useCallback(
    async (id) => {
      await deleteDocument(id);
      setSelectedDocIds((s) => s.filter((x) => x !== id));
      await refreshDocuments();
    },
    [refreshDocuments]
  );

  const toggleDocument = useCallback(
    (id) => setSelectedDocIds((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])),
    []
  );

  const ask = useCallback(
    async (rawQuestion, options = {}) => {
      const file = options.file || null;
      const question =
        rawQuestion?.trim() || (file ? "Summarize this document." : "");
      if (!question) return;
      setLoading(true);
      setError(null);
      setPrompt(question);
      try {
        let docIds = selectedDocIds.length ? selectedDocIds : null;
        if (file) {
          setUploading(true);
          try {
            const doc = await uploadDocument(file);
            docIds = [doc.id];
            await refreshDocuments();
          } finally {
            setUploading(false);
          }
        }
        const data = await runQuery(question, history, conversationId, docIds, !!file);
        const entry = {
          question,
          attachment: file ? file.name : null,
          data: { ...data, question, askedAt: new Date().toISOString() },
        };

        setWorkspace({ ...data, question, askedAt: new Date().toISOString() });
        setChatEntries((prev) => [...prev, entry]);
        setHistory((h) => [
          ...h,
          { role: "user", content: question },
          { role: "assistant", content: data.summary || data.message },
        ]);
        if (data.conversation_id) {
          setConversationId(data.conversation_id);
        }
      } catch (err) {
        setError(
          err?.response?.data?.detail || "Something went wrong reaching the AI service."
        );
      } finally {
        setLoading(false);
      }
    },
    [history, conversationId, selectedDocIds, refreshDocuments]
  );

  const reset = useCallback(() => {
    setWorkspace(null);
    setChatEntries([]);
    setHistory([]);
    setPrompt("");
    setError(null);
    setConversationId(null);
  }, []);

  const loadConversation = useCallback(async (id) => {
    setLoading(true);
    setError(null);
    try {
      const convo = await getConversation(id);
      const msgs = convo.messages || [];

      const entries = [];
      const apiHistory = [];
      for (let i = 0; i < msgs.length; i++) {
        const m = msgs[i];
        apiHistory.push({ role: m.role, content: m.content });
        if (m.role === "user") {
          const next = msgs[i + 1];
          const data = next?.response_data || { message: next?.content, summary: next?.content };
          entries.push({
            question: m.content,
            data: { ...data, question: m.content, askedAt: m.created_at },
          });
        }
      }

      setChatEntries(entries);
      setHistory(apiHistory);
      setWorkspace(entries.length ? entries[entries.length - 1].data : null);
      setConversationId(id);
      setPrompt("");
    } catch (err) {
      setError("Couldn't load that conversation.");
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <WorkspaceContext.Provider
      value={{
        history, chatEntries, workspace, prompt, loading, error,
        conversationId, ask, reset, loadConversation,
        documents, selectedDocIds, uploading, uploadError,
        upload, removeDocument, toggleDocument, refreshDocuments,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
}

export const useWorkspace = () => useContext(WorkspaceContext);