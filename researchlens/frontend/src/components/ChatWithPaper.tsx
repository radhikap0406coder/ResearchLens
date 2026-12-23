"use client";

import { useEffect, useRef, useState } from "react";\nimport type { FormEvent } from "react";
import { Bot, Send, User, BookOpen, LoaderCircle, RotateCcw } from "lucide-react";
import { chatWithPaper } from "@/lib/api";
import type { ChatMessage, ChatSource } from "@/types";

type DisplayMessage = ChatMessage & {
  sources?: ChatSource[];
};

const starterQuestions = [
  "What is the main objective of this research?",
  "Explain the methodology used in this paper.",
  "What are the key findings and results?",
  "What limitations do the authors mention?",
];

export default function ChatWithPaper({ paperId }: { paperId: string }) {
  const [messages, setMessages] = useState<DisplayMessage[]>([
    {
      role: "assistant",
      content:
        "Hello! I've got your research paper context ready. Ask me about its problem statement, methodology, datasets, results, or conclusions.",
    },
  ]);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const resetChat = () => {
    setMessages([
      {
        role: "assistant",
        content: "Chat cleared. What would you like to understand about this paper?",
      },
    ]);
    setQuestion("");
    setError("");
  };

  const sendMessage = async (event?: FormEvent, suggestedQuestion?: string) => {
    event?.preventDefault();
    const currentQuestion = (suggestedQuestion ?? question).trim();
    if (!currentQuestion || loading) return;

    const previousHistory = messages
      .filter((message) => message.role === "user" || message.role === "assistant")
      .slice(-8)
      .map(({ role, content }) => ({ role, content }));

    setMessages((current) => [
      ...current,
      { role: "user", content: currentQuestion },
    ]);
    setQuestion("");
    setLoading(true);
    setError("");

    try {
      const result = await chatWithPaper(paperId, currentQuestion, previousHistory);
      setMessages((current) => [
        ...current,
        {
          role: "assistant",
          content: result.answer,
          sources: result.sources ?? [],
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="bg-white border border-gray-200 rounded-2xl shadow-sm overflow-hidden">
      <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-gray-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
            <Bot className="w-5 h-5 text-blue-700" />
          </div>
          <div>
            <h2 className="font-bold text-gray-900">Chat with Paper</h2>
            <p className="text-xs text-gray-500">Answers grounded in your uploaded research paper</p>
          </div>
        </div>
        <button
          type="button"
          onClick={resetChat}
          disabled={loading}
          className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-blue-700 disabled:opacity-40"
        >
          <RotateCcw className="w-4 h-4" />
          Clear chat
        </button>
      </div>

      <div className="h-[460px] overflow-y-auto bg-slate-50 px-4 sm:px-6 py-5 space-y-5">
        {messages.length === 1 && (
          <div className="max-w-2xl mx-auto pt-2">
            <p className="text-sm text-gray-600 mb-3">Try asking:</p>
            <div className="grid sm:grid-cols-2 gap-2">
              {starterQuestions.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => sendMessage(undefined, item)}
                  disabled={loading}
                  className="text-left text-sm bg-white border border-gray-200 rounded-xl p-3 text-gray-700 hover:border-blue-300 hover:bg-blue-50 transition-colors disabled:opacity-50"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((message, index) => (
          <div
            key={`${message.role}-${index}`}
            className={`flex gap-3 ${message.role === "user" ? "justify-end" : "justify-start"}`}
          >
            {message.role === "assistant" && (
              <div className="w-8 h-8 shrink-0 rounded-full bg-blue-100 flex items-center justify-center">
                <Bot className="w-4 h-4 text-blue-700" />
              </div>
            )}
            <div className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3 ${
              message.role === "user"
                ? "bg-blue-600 text-white rounded-br-md"
                : "bg-white border border-gray-200 text-gray-800 rounded-bl-md"
            }`}>
              <div className="whitespace-pre-wrap text-sm leading-7">{message.content}</div>
              {message.sources && message.sources.length > 0 && (
                <div className="mt-4 pt-3 border-t border-gray-100">
                  <p className="text-[11px] uppercase tracking-wide font-bold text-gray-500 mb-2">
                    Paper excerpts used
                  </p>
                  <div className="space-y-2">
                    {message.sources.map((source) => (
                      <div key={source.chunk} className="bg-slate-50 border border-slate-100 rounded-lg p-2.5">
                        <p className="text-xs font-semibold text-blue-700 mb-1">
                          {source.page ? `Page ${source.page} · ` : ""}Chunk {source.chunk}
                        </p>
                        <p className="text-xs text-gray-600 leading-5">{source.excerpt}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            {message.role === "user" && (
              <div className="w-8 h-8 shrink-0 rounded-full bg-gray-200 flex items-center justify-center">
                <User className="w-4 h-4 text-gray-700" />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
              <Bot className="w-4 h-4 text-blue-700" />
            </div>
            <div className="bg-white border border-gray-200 rounded-2xl px-4 py-3 text-sm text-gray-500 flex items-center gap-2">
              <LoaderCircle className="w-4 h-4 animate-spin" />
              Searching the paper and preparing an answer...
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {error && (
        <div className="mx-4 mt-3 rounded-lg bg-red-50 border border-red-100 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={(event) => sendMessage(event)} className="p-4 border-t border-gray-200">
        <div className="flex items-end gap-2">
          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                void sendMessage();
              }
            }}
            rows={2}
            maxLength={4000}
            placeholder="Ask a question about this research paper..."
            className="flex-1 resize-none rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          />
          <button
            type="submit"
            disabled={!question.trim() || loading}
            className="h-11 w-12 shrink-0 rounded-xl bg-blue-600 text-white flex items-center justify-center hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </div>
        <p className="text-[11px] text-gray-400 mt-2 flex items-center gap-1">
          <BookOpen className="w-3 h-3" />
          Responses are based on the uploaded paper. Verify important findings against the original.
        </p>
      </form>
    </section>
  );
}
