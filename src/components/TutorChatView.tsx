import React, { useEffect, useRef, useState } from 'react';
import { Box, Loader2, Send, X } from 'lucide-react';
import type { ChatMessageRecord, Model3DType } from '../types';

interface TutorChatViewProps {
  messages: ChatMessageRecord[];
  onSendMessage: (message: string) => Promise<void>;
  sending: boolean;
  chatError: string | null;
  onVisualizeIn3D: (model: Model3DType, question: string) => void;
  initialDraft?: string;
  isDrawer?: boolean;
  onCloseDrawer?: () => void;
}

const QUICK_PROMPTS = [
  'Help me solve 3x^2 - 12x + 9 = 0 step by step',
  'Why does Normal force equal mg cos θ on a ramp?',
  'Explain how covalent bonds differ from ionic bonds',
  'Quiz me with a quick geometry problem',
];

const VALID_MODELS: Model3DType[] = ['calculus', 'physics', 'chemistry', 'geometry', 'astronomy'];

export const TutorChatView: React.FC<TutorChatViewProps> = ({
  messages,
  onSendMessage,
  sending,
  chatError,
  onVisualizeIn3D,
  initialDraft = '',
  isDrawer = false,
  onCloseDrawer,
}) => {
  const [input, setInput] = useState(initialDraft);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialDraft) {
      setInput(initialDraft);
    }
  }, [initialDraft]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, sending]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    setInput('');
    await onSendMessage(trimmed);
  };

  return (
    <div
      className={
        isDrawer
          ? 'flex flex-col h-full bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100'
          : 'max-w-5xl mx-auto px-4 sm:px-6 py-8'
      }
    >
      <div
        className={
          isDrawer
            ? 'flex-1 flex flex-col h-full'
            : 'rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm flex flex-col h-[74vh] min-h-[540px]'
        }
      >
        {/* Chat Header */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-950 dark:text-white">
              MAITRA Study Chatbot
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Ask homework questions, request hints, or launch any explanation in 3D
            </p>
          </div>
          {isDrawer && onCloseDrawer && (
            <button
              type="button"
              onClick={onCloseDrawer}
              aria-label="Close tutor drawer"
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Messages Thread */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {messages.length === 0 && (
            <div className="py-8 text-center max-w-md mx-auto">
              <h3 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                What are we studying today?
              </h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Ask any math, physics, chemistry, geometry, or astronomy question. I will guide you step-by-step and link directly to interactive 3D models.
              </p>
              <div className="mt-5 flex flex-col gap-2">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => onSendMessage(q)}
                    className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/60 hover:bg-blue-50 dark:hover:bg-blue-950/40 px-4 py-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const validModel = VALID_MODELS.includes(msg.recommendedModel as Model3DType)
              ? (msg.recommendedModel as Model3DType)
              : null;

            return (
              <div
                key={msg.id}
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-900 dark:text-slate-100'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.content}</p>

                  {!isUser && validModel && (
                    <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-700 flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                        3D Lab: {validModel}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          onVisualizeIn3D(
                            validModel,
                            msg.suggestedQuestion || 'Visualize this concept in 3D'
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-slate-950 transition-colors cursor-pointer"
                      >
                        <Box className="w-3.5 h-3.5" />
                        <span>Visualize in 3D</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {sending && (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-slate-100 dark:bg-slate-800 px-4 py-3 text-xs font-medium text-slate-600 dark:text-slate-300 inline-flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Thinking through the steps...</span>
              </div>
            </div>
          )}

          {chatError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-xs text-red-700 dark:text-red-300"
            >
              {chatError}
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Input Form */}
        <form
          onSubmit={handleSubmit}
          className="px-4 sm:px-6 py-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask a study question or paste an equation..."
            className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>Send</span>
          </button>
        </form>
      </div>
    </div>
  );
};
