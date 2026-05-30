"use client";
import { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";

interface Source {
  title: string;
  url: string;
}

interface Message {
  role: "user" | "assistant";
  content: string;
}

interface Session {
  id: string;
  title: string;
  query: string;
  created_at: string;
}

export default function Home() {
  const [query, setQuery] = useState("");
  const [researching, setResearching] = useState(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [summary, setSummary] = useState("");
  const [sources, setSources] = useState<Source[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [question, setQuestion] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<"summary" | "chat">("summary");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchSessions();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatLoading]);

  const fetchSessions = async () => {
    try {
      const res = await fetch("/api/sessions");
      const data = await res.json();
      setSessions(data.sessions || []);
    } catch (error) {
      console.error("Failed to fetch sessions:", error);
    }
  };

  const research = async () => {
    if (!query.trim()) return;
    setResearching(true);
    setSummary("");
    setSources([]);
    setMessages([]);
    setSessionId(null);
    setActiveTab("summary");

    try {
      const res = await fetch("/api/research", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      setSessionId(data.sessionId);
      setSummary(data.summary);
      setSources(data.sources);
      fetchSessions();
    } catch {
      setSummary("Something went wrong. Please try again.");
    }

    setResearching(false);
  };

  const chat = async () => {
    if (!question.trim() || !sessionId) return;
    const userMsg: Message = { role: "user", content: question };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setQuestion("");
    setChatLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          sessionId,
          history: updatedMessages.slice(-6),
        }),
      });
      const data = await res.json();
      setMessages([...updatedMessages, { role: "assistant", content: data.answer }]);
    } catch {
      setMessages([...updatedMessages, { role: "assistant", content: "Something went wrong." }]);
    }

    setChatLoading(false);
  };

  const loadSession = async (session: Session) => {
    setSessionId(session.id);
    setQuery(session.query);
    setMessages([]);
    setSummary("");
    setSources([]);
    setSidebarOpen(false);
    setActiveTab("chat");
  };

  return (
    <main className="min-h-screen bg-gray-950 text-white flex">

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-50 w-72 bg-gray-900 border-r border-gray-800 transform transition-transform duration-300 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} lg:relative lg:translate-x-0 lg:flex lg:flex-col`}>
        <div className="p-4 border-b border-gray-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-300">Research History</h2>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-gray-500 hover:text-white">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {sessions.length === 0 && (
            <p className="text-gray-600 text-xs text-center mt-8">No research sessions yet</p>
          )}
          {sessions.map((session) => (
            <button
              key={session.id}
              onClick={() => loadSession(session)}
              className={`w-full text-left bg-gray-800 hover:bg-gray-700 rounded-xl px-3 py-3 transition-all ${sessionId === session.id ? "border border-green-500/50" : ""}`}
            >
              <p className="text-xs text-white font-medium truncate">{session.title}</p>
              <p className="text-xs text-gray-500 mt-1">{new Date(session.created_at).toLocaleDateString()}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Sidebar Overlay */}
      {sidebarOpen && (
        <div onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-40 bg-black/50 lg:hidden" />
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-h-screen">

        {/* Header */}
        <div className="shrink-0 border-b border-gray-800 px-4 sm:px-6 py-4 flex items-center gap-4">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden text-gray-400 hover:text-white transition-colors"
          >
            ☰
          </button>
          <div className="flex-1">
            <div className="inline-flex items-center gap-2 bg-green-500/10 border border-green-500/20 rounded-full px-3 py-1 text-green-400 text-xs font-medium mb-1">
              <span className="w-1.5 h-1.5 bg-green-400 rounded-full animate-pulse"></span>
              AI Powered • RAG • Web Search
            </div>
            <h1 className="text-lg sm:text-xl font-bold text-white">AI Research Assistant</h1>
          </div>
        </div>

        <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full px-4 sm:px-6 py-6 gap-5">

          {/* Search Bar */}
          <div className="flex gap-3">
            <input
              className="flex-1 bg-gray-900 border border-gray-700 focus:border-green-500 rounded-xl px-4 py-3 text-sm outline-none transition-colors text-white placeholder-gray-500"
              placeholder="What do you want to research? e.g. 'Latest AI engineering trends 2025'"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && research()}
            />
            <button
              onClick={research}
              disabled={researching || !query.trim()}
              className="bg-green-500 hover:bg-green-600 disabled:opacity-40 disabled:cursor-not-allowed px-5 py-3 rounded-xl text-sm font-semibold transition-all active:scale-95 shrink-0"
            >
              {researching ? "⚡ Researching..." : "🔍 Research"}
            </button>
          </div>

          {/* Researching State */}
          {researching && (
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-8 text-center">
              <div className="text-4xl mb-4">🔍</div>
              <p className="text-green-400 font-semibold mb-1">Researching the web...</p>
              <p className="text-gray-500 text-sm mb-4">Searching, analyzing and synthesizing information</p>
              <div className="flex justify-center gap-1">
                <div className="w-2 h-2 bg-green-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></div>
                <div className="w-2 h-2 bg-green-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></div>
                <div className="w-2 h-2 bg-green-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></div>
              </div>
            </div>
          )}

          {/* Results */}
          {summary && !researching && (
            <div className="flex flex-col gap-4 flex-1">

              {/* Tabs */}
              <div className="flex gap-2">
                <button
                  onClick={() => setActiveTab("summary")}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${activeTab === "summary" ? "bg-green-500 text-white" : "bg-gray-800 text-gray-400 hover:text-white"}`}
                >
                  📋 Summary
                </button>
                <button
                  onClick={() => setActiveTab("chat")}
                  className={`px-4 py-2 rounded-xl text-sm font-medium transition-all ${activeTab === "chat" ? "bg-green-500 text-white" : "bg-gray-800 text-gray-400 hover:text-white"}`}
                >
                  💬 Ask Questions
                </button>
              </div>

              {/* Summary Tab */}
              {activeTab === "summary" && (
                <div className="space-y-4">
                  <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 sm:p-6">
                    <h3 className="text-sm font-semibold text-green-400 mb-4">📋 Research Summary</h3>
                    <div className="prose prose-invert prose-sm max-w-none text-gray-100 leading-relaxed">
                      <ReactMarkdown>{summary}</ReactMarkdown>
                    </div>
                  </div>

                  {/* Sources */}
                  {sources.length > 0 && (
                    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
                      <h3 className="text-sm font-semibold text-gray-400 mb-3">🔗 Sources</h3>
                      <div className="space-y-2">
                        {sources.map((source, i) => (
                          <a
                            key={i}
                            href={source.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-start gap-3 bg-gray-800 hover:bg-gray-700 rounded-xl px-4 py-3 transition-all group"
                          >
                            <span className="text-green-400 text-xs font-bold shrink-0 mt-0.5">{i + 1}</span>
                            <span className="text-xs text-gray-300 group-hover:text-white transition-colors line-clamp-2">{source.title}</span>
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  <button
                    onClick={() => setActiveTab("chat")}
                    className="w-full bg-gray-800 hover:bg-gray-700 py-3 rounded-xl text-sm font-medium transition-all"
                  >
                    💬 Ask follow-up questions →
                  </button>
                </div>
              )}

              {/* Chat Tab */}
              {activeTab === "chat" && (
                <div className="flex flex-col gap-4 flex-1">
                  <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 min-h-[300px] flex flex-col">
                    <div className="flex-1 overflow-y-auto space-y-4 mb-4">
                      {messages.length === 0 && (
                        <div className="text-center py-8">
                          <div className="text-3xl mb-2">💬</div>
                          <p className="text-gray-500 text-sm">Ask anything about your research</p>
                          <p className="text-gray-700 text-xs mt-1">I have access to all the sources we just researched</p>
                        </div>
                      )}
                      {messages.map((msg, i) => (
                        <div key={i} className={`flex gap-2 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                          {msg.role === "assistant" && (
                            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center text-xs font-bold shrink-0 mt-1">AI</div>
                          )}
                          <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${msg.role === "user" ? "bg-green-500 text-white rounded-br-sm" : "bg-gray-800 text-gray-100 rounded-bl-sm"}`}>
                            <ReactMarkdown>{msg.content}</ReactMarkdown>
                          </div>
                          {msg.role === "user" && (
                            <div className="w-7 h-7 rounded-full bg-gray-700 flex items-center justify-center text-xs font-bold shrink-0 mt-1">You</div>
                          )}
                        </div>
                      ))}
                      {chatLoading && (
                        <div className="flex gap-2 justify-start">
                          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center text-xs font-bold shrink-0">AI</div>
                          <div className="bg-gray-800 rounded-2xl rounded-bl-sm px-4 py-3">
                            <div className="flex gap-1">
                              <div className="w-2 h-2 bg-green-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }}></div>
                              <div className="w-2 h-2 bg-green-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }}></div>
                              <div className="w-2 h-2 bg-green-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }}></div>
                            </div>
                          </div>
                        </div>
                      )}
                      <div ref={bottomRef} />
                    </div>

                    <div className="flex gap-2 border-t border-gray-800 pt-4">
                      <input
                        className="flex-1 bg-gray-800 border border-gray-700 focus:border-green-500 rounded-xl px-4 py-2.5 text-sm outline-none transition-colors text-white placeholder-gray-500"
                        placeholder="Ask a follow-up question..."
                        value={question}
                        onChange={(e) => setQuestion(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && chat()}
                      />
                      <button
                        onClick={chat}
                        disabled={chatLoading || !question.trim()}
                        className="bg-green-500 hover:bg-green-600 disabled:opacity-40 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all active:scale-95"
                      >
                        Ask
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Empty State */}
          {!summary && !researching && (
            <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 py-12">
              <div className="text-6xl">🔬</div>
              <h2 className="text-xl font-semibold text-white">Research anything</h2>
              <p className="text-gray-400 text-sm max-w-md">Type a topic above and I'll search the web, analyze multiple sources, and give you a comprehensive research summary you can then chat with.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 w-full max-w-lg">
                {[
                  "Latest AI engineering trends 2025",
                  "How does RAG architecture work",
                  "Best practices for Next.js performance",
                  "LangChain vs LlamaIndex comparison",
                ].map((suggestion, i) => (
                  <button
                    key={i}
                    onClick={() => setQuery(suggestion)}
                    className="text-left bg-gray-900 hover:bg-gray-800 border border-gray-800 hover:border-green-500/50 rounded-xl px-4 py-3 text-xs text-gray-400 hover:text-white transition-all"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <p className="text-center text-gray-700 text-xs pb-4">Built with Next.js, Groq AI, Supabase & Tavily</p>
      </div>
    </main>
  );
}