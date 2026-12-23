import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  Maximize2,
  Plus,
  Send,
  User,
  X,
} from 'lucide-react';
import { sendAiChatMessage } from '../../lib/api.js';

const ASSISTANT_AVATAR = '/images/eco-assistant-avatar.jpg';

const QUICK_PROMPTS = [
  'Explain my emissions breakdown',
  'How can I cut transport emissions?',
  'Tips to save home electricity',
];

export default function FloatingEcoAssistant() {
  const [open, setOpen] = useState(false);
  const [chatId, setChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    }
  }, [messages.length, sending, open]);

  useEffect(() => {
    if (!open) return undefined;
    const focusTimer = setTimeout(() => {
      inputRef.current?.focus();
    }, 80);

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleNewChat = () => {
    setChatId(null);
    setMessages([]);
    setError('');
    setInput('');
    inputRef.current?.focus();
  };

  const handleSend = async (rawText) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;

    setError('');
    const optimisticId = `temp-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: optimisticId, role: 'user', content: trimmed },
    ]);
    setInput('');
    setSending(true);

    try {
      let data;
      try {
        data = await sendAiChatMessage({
          chatId: chatId || undefined,
          message: trimmed,
        });
      } catch (firstErr) {
        // Recover cleanly if the stored chatId was deleted elsewhere (e.g. from /app/coach)
        if (chatId && firstErr.response?.status === 404) {
          setChatId(null);
          data = await sendAiChatMessage({
            message: trimmed,
          });
        } else {
          throw firstErr;
        }
      }

      if (data.chat?.id) {
        setChatId(data.chat.id);
      }

      const assistantContent =
        data.reply ||
        data.chat?.messages?.[data.chat.messages.length - 1]?.content ||
        'I am here to help with your EcoTrack sustainability questions.';

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: assistantContent,
          isWarning: Boolean(data.isWarning),
        },
      ]);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticId));
      setInput(trimmed);
      setError(
        err.response?.data?.message || 'Unable to reach Eco Assistant right now.'
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-20 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-24 sm:right-5 lg:bottom-6 lg:right-6">
      {/* Chat Panel */}
      {open && (
        <section
          role="dialog"
          aria-label="AI Eco Assistant"
          className="flex h-[min(480px,calc(100vh-11rem))] w-[calc(100vw-2rem)] max-w-[380px] flex-col overflow-hidden rounded-3xl border border-emerald-400/30 bg-[#052614]/95 text-white shadow-2xl shadow-black/60 backdrop-blur-xl sm:h-[min(520px,calc(100vh-9rem))] lg:h-[min(540px,calc(100vh-7rem))]"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-gradient-to-r from-[#052e16] via-[#064e3b]/80 to-[#052e16] px-4 py-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <div className="relative h-10 w-10 shrink-0">
                <img
                  src={ASSISTANT_AVATAR}
                  alt="Eco Assistant"
                  className="h-full w-full rounded-full object-cover ring-2 ring-emerald-300/60 shadow-md shadow-emerald-950/60"
                />
                <span
                  aria-hidden="true"
                  className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)] ring-2 ring-[#052e16]"
                />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold leading-tight text-white">
                  Eco Assistant
                </h2>
                <p className="truncate text-[11px] text-emerald-200/80">
                  Online · Sustainability AI
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={handleNewChat}
                title="Start new chat"
                aria-label="Start new chat"
                className="rounded-lg p-1.5 text-emerald-200/80 transition hover:bg-white/10 hover:text-white"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
              <Link
                to="/app/coach"
                onClick={() => setOpen(false)}
                title="Open full AI Eco Coach"
                aria-label="Open full AI Eco Coach"
                className="rounded-lg p-1.5 text-emerald-200/80 transition hover:bg-white/10 hover:text-white"
              >
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => setOpen(false)}
                title="Close Eco Assistant"
                aria-label="Close Eco Assistant"
                className="rounded-lg p-1.5 text-emerald-200/80 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div
            ref={scrollRef}
            className="flex-1 space-y-3 overflow-y-auto bg-slate-950/35 p-3.5"
          >
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center px-2 text-center">
                <div className="relative">
                  <div
                    aria-hidden="true"
                    className="absolute -inset-1.5 rounded-full bg-emerald-400/25 blur-md"
                  />
                  <img
                    src={ASSISTANT_AVATAR}
                    alt="Eco Assistant"
                    className="relative h-16 w-16 rounded-full object-cover ring-2 ring-emerald-300/60 shadow-lg shadow-black/40"
                  />
                </div>
                <p className="mt-3.5 text-sm font-semibold text-white">
                  Hi! I&apos;m your Eco Assistant
                </p>
                <p className="mt-1 text-xs leading-relaxed text-emerald-200/75">
                  Ask me about your carbon breakdown, travel, electricity, fuel, or waste habits.
                </p>

                <div className="mt-4 flex w-full flex-col gap-1.5">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      disabled={sending}
                      onClick={() => handleSend(prompt)}
                      className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 px-3 py-2 text-left text-xs font-medium text-emerald-100 transition hover:border-emerald-400/50 hover:bg-emerald-500/25 hover:text-white disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2 ${
                    msg.role === 'user' ? 'flex-row-reverse' : ''
                  }`}
                >
                  {msg.role === 'user' ? (
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white">
                      <User className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                  ) : msg.isWarning ? (
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-amber-500/25 text-amber-300">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                  ) : (
                    <img
                      src={ASSISTANT_AVATAR}
                      alt=""
                      aria-hidden="true"
                      className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-emerald-300/40"
                    />
                  )}
                  <div
                    role={msg.isWarning ? 'alert' : undefined}
                    className={`min-w-0 max-w-[82%] break-words rounded-2xl px-3 py-2 text-xs leading-relaxed sm:text-[13px] ${
                      msg.role === 'user'
                        ? 'bg-[#059669] text-white'
                        : msg.isWarning
                        ? 'border border-amber-400/45 bg-amber-950/75 text-amber-100'
                        : 'border border-white/10 bg-slate-950/65 text-emerald-50'
                    }`}
                  >
                    <p className="whitespace-pre-line break-words">{msg.content}</p>
                  </div>
                </div>
              ))
            )}

            {sending && (
              <div className="flex items-start gap-2">
                <img
                  src={ASSISTANT_AVATAR}
                  alt=""
                  aria-hidden="true"
                  className="h-7 w-7 shrink-0 rounded-full object-cover ring-1 ring-emerald-300/40"
                />
                <div className="rounded-2xl border border-white/10 bg-slate-950/65 px-3.5 py-2.5">
                  <div className="flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-400 [animation-delay:-0.3s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-400 [animation-delay:-0.15s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-emerald-400" />
                  </div>
                </div>
              </div>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 border-t border-rose-400/30 bg-rose-950/80 px-3.5 py-2 text-[11px] text-rose-200"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="min-w-0 truncate">{error}</span>
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend(input);
            }}
            className="flex min-w-0 items-center gap-2 border-t border-white/10 bg-[#041f11]/90 p-3"
          >
            <label htmlFor="floating-assistant-input" className="sr-only">
              Message Eco Assistant
            </label>
            <input
              ref={inputRef}
              id="floating-assistant-input"
              type="text"
              maxLength={1000}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask Eco Assistant..."
              className="min-w-0 flex-1 rounded-xl border border-white/15 bg-slate-950/70 px-3 py-2 text-xs text-white placeholder:text-emerald-200/50 focus:border-emerald-400 focus:outline-none sm:text-sm"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#059669] to-emerald-500 text-white shadow-md shadow-emerald-950/40 transition hover:from-emerald-500 hover:to-emerald-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Realistic Avatar Launcher Button */}
      <div className="relative flex items-center gap-2.5">
        {!open && (
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="hidden items-center gap-1.5 rounded-full border border-emerald-300/35 bg-[#052614]/90 px-3.5 py-1.5 text-xs font-semibold text-emerald-100 shadow-lg shadow-black/40 backdrop-blur-md transition-all duration-200 hover:border-emerald-300/60 hover:bg-[#064e3b] hover:text-white sm:inline-flex"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]" />
            Ask Eco AI
          </button>
        )}

        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-label={open ? 'Close AI Eco Assistant' : 'Open AI Eco Assistant'}
          aria-expanded={open}
          title={open ? 'Close Eco Assistant' : 'Chat with Eco Assistant'}
          className={`group relative flex h-14 w-14 items-center justify-center rounded-full shadow-2xl shadow-black/60 transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 sm:h-16 sm:w-16 ${
            open ? 'scale-95' : 'animate-float-slow hover:scale-110'
          }`}
        >
          {/* Ambient glow pulse ring */}
          {!open && (
            <>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -inset-1 rounded-full bg-emerald-400/30 opacity-75 blur-md transition-opacity group-hover:opacity-100"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 animate-ping rounded-full bg-emerald-400/20 [animation-duration:3s]"
              />
            </>
          )}

          {/* Realistic 3D Avatar Image */}
          <span className="relative h-full w-full overflow-hidden rounded-full ring-2 ring-emerald-300/75 transition-all group-hover:ring-emerald-200">
            <img
              src={ASSISTANT_AVATAR}
              alt="AI Eco Assistant"
              className={`h-full w-full object-cover transition-all duration-300 ${
                open ? 'scale-95 brightness-50 blur-[1px]' : 'group-hover:scale-110'
              }`}
            />
            {open && (
              <span className="absolute inset-0 flex items-center justify-center text-white">
                <X className="h-6 w-6" aria-hidden="true" />
              </span>
            )}
          </span>

          {/* Active online indicator */}
          {!open && (
            <span
              aria-hidden="true"
              className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,1)] ring-2 ring-[#052e16]"
            />
          )}
        </button>
      </div>
    </div>
  );
}
