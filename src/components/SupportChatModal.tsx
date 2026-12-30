import { useEffect, useState } from 'react';
import { X, Send, Headphones, ChevronDown, ChevronUp, LogIn } from 'lucide-react';
import { apiRequest, type PublicUser } from '../lib/api';

interface SupportChatModalProps {
  user: PublicUser | null;
  onRequireLogin: () => void;
  onClose: () => void;
}

interface FaqItem {
  id: string;
  q: string;
  a: string;
}

interface SupportMsg {
  id: string;
  senderRole: 'user' | 'admin' | 'system';
  senderName: string;
  body: string;
  createdAt: string;
}

interface Conversation {
  id: string;
  subject: string;
  status: string;
  messages: SupportMsg[];
}

export function SupportChatModal({ user, onRequireLogin, onClose }: SupportChatModalProps) {
  const [faq, setFaq] = useState<FaqItem[]>([]);
  const [openFaq, setOpenFaq] = useState<string | null>(null);
  const [messages, setMessages] = useState<SupportMsg[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<{ faq: FaqItem[] }>('/api/support/faq')
      .then((res) => setFaq(res.faq))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) {
      setMessages([]);
      return;
    }
    apiRequest<{ conversations: Conversation[] }>('/api/support/conversations')
      .then((res) => {
        const latest = res.conversations[0];
        setMessages(latest ? latest.messages : []);
      })
      .catch(() => {});
  }, [user]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    if (!user) {
      onRequireLogin();
      return;
    }
    setSending(true);
    setError(null);
    try {
      const res = await apiRequest<{ messages: SupportMsg[] }>('/api/support/messages', {
        method: 'POST',
        body: { body: trimmed, subject: 'Player Support Ticket' },
      });
      setMessages((prev) => [...prev, ...res.messages]);
      setDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send message.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Zplay Support Center"
      className="fixed inset-0 z-[80] bg-black/65 backdrop-blur-sm flex items-end justify-end sm:p-5"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:w-[390px] h-[82vh] sm:h-[560px] bg-[#101824] rounded-t-3xl sm:rounded-2xl border border-[#25364a] flex flex-col overflow-hidden shadow-2xl"
      >
        <div className="px-4 py-3.5 bg-gradient-to-r from-[#27b952] to-[#1d9641] flex items-center justify-between text-white shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <Headphones className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-extrabold leading-tight truncate">Zplay Support Center</p>
              <p className="text-[11px] text-white/90 truncate">Automated FAQ + Support Ticket Queue</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close support chat"
            className="w-8 h-8 rounded-lg hover:bg-black/20 flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto z-scroll p-3.5 space-y-3">
          {/* Quick FAQ Accordion */}
          {faq.length > 0 && (
            <div className="rounded-2xl bg-[#152030] border border-[#223449] overflow-hidden">
              <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-slate-400 border-b border-[#223449]">
                Help FAQ
              </p>
              <div className="divide-y divide-[#1f2f43]">
                {faq.map((item) => {
                  const open = openFaq === item.id;
                  return (
                    <div key={item.id}>
                      <button
                        type="button"
                        onClick={() => setOpenFaq(open ? null : item.id)}
                        className="w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left text-xs font-semibold text-slate-100 hover:bg-[#1a293d] cursor-pointer"
                      >
                        <span>{item.q}</span>
                        {open ? (
                          <ChevronUp className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        )}
                      </button>
                      {open && (
                        <p className="px-3 pb-2.5 text-[11px] text-slate-300 leading-relaxed">
                          {item.a}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {!user ? (
            <div className="rounded-2xl bg-[#152030] border border-[#223449] p-4 text-center space-y-2.5">
              <p className="text-xs text-slate-300 leading-relaxed">
                Sign in to open a saved support ticket and receive replies from an administrator in your inbox.
              </p>
              <button
                type="button"
                onClick={onRequireLogin}
                className="h-9 px-4 rounded-xl bg-[#27b952] hover:bg-[#22a648] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In to Send Ticket
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 px-1">
                Your Support Ticket
              </p>
              {messages.length === 0 ? (
                <p className="text-xs text-slate-400 px-1">
                  Send a message below to queue a ticket for the admin Support Inbox.
                </p>
              ) : (
                messages.map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col ${m.senderRole === 'user' ? 'items-end' : 'items-start'}`}
                  >
                    <span className="text-[10px] text-slate-500 px-1 mb-0.5">{m.senderName}</span>
                    <div
                      className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                        m.senderRole === 'user'
                          ? 'bg-[#27b952] text-white rounded-br-sm'
                          : m.senderRole === 'admin'
                          ? 'bg-[#284570] text-white rounded-bl-sm border border-[#456ea8]'
                          : 'bg-[#1a2738] text-slate-200 rounded-bl-sm border border-[#2a3f57]'
                      }`}
                    >
                      {m.body}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {error && (
            <p className="rounded-xl bg-rose-500/15 border border-rose-500/40 px-3 py-2 text-xs text-rose-200">
              {error}
            </p>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(draft);
          }}
          className="p-3 bg-[#152030] border-t border-[#223347] flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            value={draft}
            disabled={!user || sending}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={user ? 'Describe your issue...' : 'Sign in to message support'}
            className="flex-1 h-10 px-3.5 rounded-xl bg-[#0b121c] border border-[#2a3f57] focus:border-[#27b952] focus:outline-none text-sm text-white placeholder:text-slate-400 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={!user || sending || !draft.trim()}
            aria-label="Send support message"
            className="w-10 h-10 rounded-xl bg-[#27b952] hover:bg-[#22a648] disabled:opacity-50 text-white flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
