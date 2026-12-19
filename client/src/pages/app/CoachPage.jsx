import { memo, useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Bot,
  Check,
  History,
  Info,
  MessageSquare,
  Pencil,
  Plus,
  Send,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import PageHeader from '../../components/ui/PageHeader.jsx';
import Badge from '../../components/ui/Badge.jsx';
import Button from '../../components/ui/Button.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import LoadingSpinner from '../../components/ui/LoadingSpinner.jsx';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/ui/Card.jsx';
import {
  createAiChat,
  deleteAiChat,
  fetchAiChat,
  fetchAiChats,
  fetchAiRecommendations,
  renameAiChat,
  sendAiChatMessage,
} from '../../lib/api.js';

const ChatMessageBubble = memo(function ChatMessageBubble({ msg }) {
  const isWarning = Boolean(msg.isWarning);

  return (
    <div
      className={`flex items-start gap-2.5 ${
        msg.role === 'user' ? 'flex-row-reverse' : ''
      }`}
    >
      <div
        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl sm:h-8 sm:w-8 ${
          msg.role === 'user'
            ? 'bg-emerald-500 text-white'
            : isWarning
            ? 'bg-amber-500/25 text-amber-300 ring-1 ring-amber-400/40'
            : 'bg-white/10 text-emerald-200'
        }`}
      >
        {msg.role === 'user' ? (
          <User className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
        ) : isWarning ? (
          <AlertTriangle className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
        ) : (
          <Bot className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
        )}
      </div>
      <div
        role={isWarning ? 'alert' : undefined}
        className={`min-w-0 max-w-[85%] break-words rounded-2xl px-3 py-2 text-sm leading-relaxed sm:max-w-[80%] sm:px-4 sm:py-2.5 ${
          msg.role === 'user'
            ? 'bg-[#059669] text-white'
            : isWarning
            ? 'border border-amber-400/45 bg-amber-950/75 text-amber-100'
            : 'border border-white/10 bg-slate-950/60 text-emerald-50'
        }`}
      >
        {isWarning && (
          <p className="mb-1 text-[11px] font-bold uppercase tracking-wider text-amber-300">
            Off-topic Warning
          </p>
        )}
        <p className="whitespace-pre-line break-words">{msg.content}</p>
      </div>
    </div>
  );
});

const SUGGESTED_PROMPTS = [
  'Explain my recorded emissions breakdown',
  'How can I cut my transport emissions?',
  'Tips to reduce home electricity usage',
  'How should I manage food & plastic waste?',
  'Suggest a realistic weekly sustainability plan',
];

export default function CoachPage() {
  const [recData, setRecData] = useState(null);
  const [loadingRecs, setLoadingRecs] = useState(true);
  const [recError, setRecError] = useState('');

  // Chat sessions state
  const [chats, setChats] = useState([]);
  const [loadingChats, setLoadingChats] = useState(true);
  const [activeChatId, setActiveChatId] = useState(null);
  const [activeChatTitle, setActiveChatTitle] = useState('New Eco Chat');
  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  // Rename state
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');

  // Delete state
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  // Composer state
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState('');
  const [historyOpen, setHistoryOpen] = useState(false);

  const chatScrollRef = useRef(null);

  useEffect(() => {
    if (!historyOpen) return undefined;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setHistoryOpen(false);
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [historyOpen]);

  const loadRecommendations = useCallback(async () => {
    setLoadingRecs(true);
    setRecError('');
    try {
      const data = await fetchAiRecommendations();
      setRecData(data);
    } catch (err) {
      setRecError(
        err.response?.data?.message || 'Unable to load Eco Coach recommendations.'
      );
    } finally {
      setLoadingRecs(false);
    }
  }, []);

  const selectChat = useCallback(async (chatId) => {
    setHistoryOpen(false);
    if (!chatId) {
      setActiveChatId(null);
      setActiveChatTitle('New Eco Chat');
      setMessages([]);
      return;
    }

    setLoadingMessages(true);
    setChatError('');
    try {
      const data = await fetchAiChat(chatId);
      setActiveChatId(data.chat.id);
      setActiveChatTitle(data.chat.title);
      setMessages(data.chat.messages || []);
    } catch (err) {
      setChatError(err.response?.data?.message || 'Unable to load chat history.');
    } finally {
      setLoadingMessages(false);
    }
  }, []);

  const loadChats = useCallback(async () => {
    setLoadingChats(true);
    try {
      const data = await fetchAiChats();
      const list = data.chats || [];
      setChats(list);
      if (list.length > 0) {
        await selectChat(list[0].id);
      }
    } catch {
      // Non-blocking: user can still start a new chat
    } finally {
      setLoadingChats(false);
    }
  }, [selectChat]);

  useEffect(() => {
    loadRecommendations();
    loadChats();
  }, [loadRecommendations, loadChats]);

  useEffect(() => {
    const el = chatScrollRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }, [messages.length, sending]);

  const handleNewChat = async () => {
    setChatError('');
    try {
      const data = await createAiChat({ title: 'New Eco Chat' });
      const created = data.chat;
      setChats((prev) => [
        {
          id: created.id,
          title: created.title,
          messageCount: 0,
          lastMessage: '',
          updatedAt: created.updatedAt,
          createdAt: created.createdAt,
        },
        ...prev,
      ]);
      setActiveChatId(created.id);
      setActiveChatTitle(created.title);
      setMessages([]);
      setHistoryOpen(false);
      toast.success('Started a new chat');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not start a new chat');
    }
  };

  const startRename = (chat) => {
    setRenamingId(chat.id);
    setRenameValue(chat.title);
  };

  const submitRename = async (chatId) => {
    const trimmed = renameValue.trim();
    if (!trimmed) {
      toast.error('Chat name cannot be empty');
      return;
    }
    try {
      const data = await renameAiChat(chatId, { title: trimmed });
      setChats((prev) =>
        prev.map((c) => (c.id === chatId ? { ...c, title: data.chat.title } : c))
      );
      if (activeChatId === chatId) {
        setActiveChatTitle(data.chat.title);
      }
      setRenamingId(null);
      toast.success('Chat renamed');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to rename chat');
    }
  };

  const confirmDeleteChat = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAiChat(deleteTarget.id);
      const remaining = chats.filter((c) => c.id !== deleteTarget.id);
      setChats(remaining);
      if (activeChatId === deleteTarget.id) {
        if (remaining.length > 0) {
          await selectChat(remaining[0].id);
        } else {
          setActiveChatId(null);
          setActiveChatTitle('New Eco Chat');
          setMessages([]);
        }
      }
      toast.success('Chat deleted');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to delete chat');
    } finally {
      setDeleting(false);
    }
  };

  const sendMessage = async (textToSend) => {
    const trimmed = textToSend.trim();
    if (!trimmed || sending) return;

    setChatError('');
    const optimisticUserMsg = {
      id: `temp-${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimisticUserMsg]);
    setInput('');
    setSending(true);

    try {
      const data = await sendAiChatMessage({
        chatId: activeChatId || undefined,
        message: trimmed,
      });

      const savedChat = data.chat;
      if (data.isWarning) {
        toast.error("Please don't ask unrelated questions. Ask about EcoTrack & sustainability.");
      }
      if (savedChat) {
        setActiveChatId(savedChat.id);
        setActiveChatTitle(savedChat.title);
        const latestMsgs = savedChat.messages || [];
        const persistedUser = latestMsgs[latestMsgs.length - 2];
        const persistedAssistant = latestMsgs[latestMsgs.length - 1];

        setMessages((prev) => {
          if (prev.length <= 1) return latestMsgs;
          const updated = prev.map((m) =>
            m.id === optimisticUserMsg.id && persistedUser ? persistedUser : m
          );
          if (persistedAssistant) {
            updated.push(persistedAssistant);
          }
          return updated;
        });

        setChats((prev) => {
          const exists = prev.some((c) => c.id === savedChat.id);
          const summary = {
            id: savedChat.id,
            title: savedChat.title,
            messageCount: latestMsgs.length,
            lastMessage: data.reply,
            updatedAt: savedChat.updatedAt,
            createdAt: savedChat.createdAt,
          };
          if (!exists) return [summary, ...prev];
          return [summary, ...prev.filter((c) => c.id !== savedChat.id)];
        });
      }
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUserMsg.id));
      setInput(trimmed);
      setChatError(
        err.response?.data?.message || 'Unable to send message to Eco Coach.'
      );
    } finally {
      setSending(false);
    }
  };

  const conversationListContent = loadingChats ? (
    <LoadingSpinner size="sm" label="Loading chats..." className="py-8" />
  ) : chats.length === 0 ? (
    <div className="rounded-xl border border-dashed border-white/15 px-4 py-8 text-center text-xs text-emerald-200/75">
      No saved chats yet. Start a conversation or click <strong>New</strong>.
    </div>
  ) : (
    <ul className="max-h-[calc(100vh-12rem)] space-y-1.5 overflow-y-auto pr-1 lg:max-h-[420px]">
      {chats.map((chat) => {
        const isActive = chat.id === activeChatId;
        const isRenaming = renamingId === chat.id;

        return (
          <li
            key={chat.id}
            className={`group rounded-xl border p-2.5 transition ${
              isActive
                ? 'border-emerald-400/45 bg-emerald-500/20'
                : 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/10'
            }`}
          >
            {isRenaming ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitRename(chat.id);
                }}
                className="flex items-center gap-1.5"
              >
                <input
                  type="text"
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  maxLength={100}
                  autoFocus
                  aria-label="Rename chat"
                  className="min-w-0 flex-1 rounded-lg border border-emerald-400/40 bg-slate-950/70 px-2.5 py-1 text-xs text-white focus:outline-none"
                />
                <button
                  type="submit"
                  aria-label="Save chat name"
                  className="rounded-lg p-1 text-emerald-300 hover:bg-emerald-500/20"
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setRenamingId(null)}
                  aria-label="Cancel rename"
                  className="rounded-lg p-1 text-emerald-200/70 hover:bg-white/10"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </form>
            ) : (
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => selectChat(chat.id)}
                  className="min-w-0 flex-1 text-left"
                >
                  <p className="truncate text-xs font-semibold text-white">
                    {chat.title}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-emerald-200/65">
                    {chat.lastMessage || 'No messages yet'}
                  </p>
                </button>
                <div className="flex shrink-0 items-center gap-0.5 opacity-80 transition group-hover:opacity-100">
                  <button
                    type="button"
                    onClick={() => startRename(chat)}
                    aria-label={`Rename ${chat.title}`}
                    title="Rename chat"
                    className="rounded-lg p-1.5 text-emerald-200/70 hover:bg-white/10 hover:text-white"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(chat)}
                    aria-label={`Delete ${chat.title}`}
                    title="Delete chat"
                    className="rounded-lg p-1.5 text-emerald-200/70 hover:bg-rose-500/20 hover:text-rose-200"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );

  return (
    <div className="min-w-0 space-y-6 sm:space-y-8">
      <PageHeader
        title="AI Eco Coach"
        description="Interactive sustainability chatbot grounded in your anonymized recorded activity breakdown."
        badge={
          <Badge variant={recData?.source === 'ai' ? 'emerald' : 'mint'}>
            {recData?.source === 'ai' ? 'LLM Connected' : 'Smart Eco Coach'}
          </Badge>
        }
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setHistoryOpen(true)}
              className="lg:hidden"
            >
              <History className="h-4 w-4" aria-hidden="true" />
              History
              {chats.length > 0 && (
                <span className="ml-0.5 rounded-full bg-emerald-400/25 px-1.5 py-0.5 text-[10px] font-bold leading-none text-emerald-200">
                  {chats.length}
                </span>
              )}
            </Button>
            <Button variant="primary" size="sm" onClick={handleNewChat}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Chat
            </Button>
          </>
        }
      />

      <div
        role="note"
        className="flex items-start gap-2.5 rounded-xl border border-emerald-400/25 bg-emerald-500/15 p-3 text-xs text-emerald-200 backdrop-blur-md sm:p-3.5"
      >
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
        <span>
          <strong>Advisory boundary:</strong> Eco Coach receives only anonymized
          category totals—never your email, name, or secrets—and never invents
          carbon math.
        </span>
      </div>

      {/* Real Chatbot Workspace: Desktop Left Sidebar + Right Chat Window */}
      <div className="grid min-w-0 items-start gap-5 sm:gap-6 lg:grid-cols-12">
        {/* Desktop Chat Sessions Sidebar (hidden on small screens; use History button) */}
        <Card className="hidden min-w-0 lg:col-span-4 lg:block">
          <CardHeader className="flex flex-row items-center justify-between gap-2 px-4 py-3.5 sm:px-6 sm:py-4">
            <div className="min-w-0">
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                <span className="truncate">Conversations</span>
              </CardTitle>
              <CardDescription className="truncate">Saved coaching threads</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={handleNewChat} className="shrink-0">
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New
            </Button>
          </CardHeader>
          <CardContent className="p-3">{conversationListContent}</CardContent>
        </Card>

        {/* Active Chat Thread */}
        <Card className="min-w-0 lg:col-span-8">
          <CardHeader className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6 sm:py-4">
            <div className="min-w-0 flex-1">
              <CardTitle className="flex items-center gap-2">
                <Bot className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                <span className="truncate">{activeChatTitle}</span>
              </CardTitle>
              <CardDescription>
                Ask about your emissions breakdown, transport, electricity, fuel, waste, or weekly habits
              </CardDescription>
            </div>
            {activeChatId && (
              <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => startRename({ id: activeChatId, title: activeChatTitle })}
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-emerald-100 hover:bg-white/15"
                >
                  <Pencil className="h-3 w-3" aria-hidden="true" />
                  Rename
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDeleteTarget({ id: activeChatId, title: activeChatTitle })
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20"
                >
                  <Trash2 className="h-3 w-3" aria-hidden="true" />
                  Delete
                </button>
              </div>
            )}
          </CardHeader>

          <CardContent className="space-y-4 p-3.5 sm:p-6">
            {/* Message Thread */}
            <div
              ref={chatScrollRef}
              className="h-[320px] space-y-3 overflow-y-auto rounded-2xl border border-white/10 bg-slate-950/35 p-3 sm:h-[380px] sm:p-4"
            >
              {loadingMessages ? (
                <LoadingSpinner size="md" label="Loading conversation..." className="h-full" />
              ) : messages.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-400/20 text-emerald-200">
                    <Bot className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-white">
                    Start chatting with your Eco Coach
                  </p>
                  <p className="mt-1 max-w-md text-xs text-emerald-200/75">
                    Pick a suggested prompt below or ask any question about your footprint, energy, travel, fuel, or waste.
                  </p>
                </div>
              ) : (
                messages.map((msg, idx) => (
                  <ChatMessageBubble key={msg.id || idx} msg={msg} />
                ))
              )}

              {sending && (
                <div className="flex items-start gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white/10 text-emerald-200">
                    <Bot className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-slate-950/60 px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 animate-bounce rounded-full bg-emerald-400 [animation-delay:-0.3s]" />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-emerald-400 [animation-delay:-0.15s]" />
                      <span className="h-2 w-2 animate-bounce rounded-full bg-emerald-400" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Suggested Prompts */}
            <div className="flex flex-wrap gap-2">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={sending}
                  onClick={() => sendMessage(prompt)}
                  className="rounded-2xl border border-emerald-400/25 bg-emerald-500/15 px-3 py-1.5 text-left text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/30 hover:text-white disabled:opacity-50 sm:rounded-full sm:py-1"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {chatError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-rose-400/30 bg-rose-950/75 px-3.5 py-2.5 text-xs text-rose-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{chatError}</span>
              </div>
            )}

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage(input);
              }}
              className="flex min-w-0 items-center gap-2"
            >
              <label htmlFor="coach-chat-input" className="sr-only">
                Ask Eco Coach a question
              </label>
              <input
                id="coach-chat-input"
                type="text"
                maxLength={1000}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about your footprint, transport, energy..."
                className="min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-950/60 px-3 py-2.5 text-sm text-white placeholder:text-emerald-200/50 focus:border-[#059669] focus:outline-none sm:px-4"
              />
              <Button
                type="submit"
                variant="primary"
                disabled={sending || !input.trim()}
                aria-label="Send message"
                className="shrink-0 px-3 sm:px-4"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Send</span>
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Personalized Recommendations */}
      <Card className="min-w-0">
        <CardHeader className="px-4 py-3.5 sm:px-6 sm:py-4">
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 shrink-0 text-[#059669]" aria-hidden="true" />
            Personalized Recommendations
          </CardTitle>
          <CardDescription>
            {recData?.summary || 'Analyzing your recorded category breakdown...'}
          </CardDescription>
        </CardHeader>
        <CardContent className="p-4 sm:p-6">
          {loadingRecs ? (
            <LoadingSpinner size="sm" label="Generating recommendations..." className="py-6" />
          ) : recError ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-400/30 bg-rose-950/75 p-4 text-sm text-rose-200"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{recError}</span>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {recData?.recommendations?.map((rec) => (
                <div
                  key={rec.title}
                  className="flex min-w-0 flex-col justify-between rounded-2xl border border-white/15 bg-slate-950/40 p-4"
                >
                  <div>
                    <Badge variant="mint" className="capitalize">
                      {rec.category}
                    </Badge>
                    <h3 className="mt-3 text-sm font-semibold text-white">
                      {rec.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-emerald-200/80">
                      {rec.action}
                    </p>
                  </div>
                  {rec.weeklyHabit && (
                    <div className="mt-4 rounded-xl bg-emerald-500/15 p-2.5 text-xs text-emerald-200">
                      <strong>Weekly habit:</strong> {rec.weeklyHabit}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Mobile Chat History Slide-Over Drawer */}
      {historyOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Chat history"
        >
          <div
            className="fixed inset-0 bg-slate-950/70 backdrop-blur-xs"
            onClick={() => setHistoryOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-xs flex-col border-l border-white/15 bg-[#052e16]/95 text-white shadow-2xl backdrop-blur-xl">
            <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-4">
              <div className="min-w-0">
                <h2 className="flex items-center gap-2 text-base font-bold text-white">
                  <History className="h-4 w-4 shrink-0 text-emerald-300" aria-hidden="true" />
                  Chat History
                </h2>
                <p className="text-xs text-emerald-200/75">
                  {chats.length} saved {chats.length === 1 ? 'thread' : 'threads'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setHistoryOpen(false)}
                aria-label="Close chat history"
                className="rounded-xl p-1.5 text-emerald-200/80 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="border-b border-white/10 p-3">
              <Button
                variant="primary"
                size="sm"
                onClick={handleNewChat}
                className="w-full"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                New Chat
              </Button>
            </div>

            <div className="flex-1 overflow-y-auto p-3">{conversationListContent}</div>
          </aside>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete chat?"
        description={
          deleteTarget
            ? `Delete "${deleteTarget.title}" and all of its messages? This cannot be undone.`
            : ''
        }
        confirmLabel={deleting ? 'Deleting...' : 'Delete'}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteChat}
        loading={deleting}
      />
    </div>
  );
}
