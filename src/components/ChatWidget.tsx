import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { X, Send, MessageSquare } from "lucide-react";
import { toast } from "sonner";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "1",
      role: "assistant",
      content:
        "👋 Hello! I'm the Confucius Institute at the University of Nairobi assistant. I can help with events, registration, and our programs. How can I help you today?",
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/ai-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: userMessage.content,
          conversationHistory: messages.map(m => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      if (!response.ok) {
        const errorData = await response.text();
        console.error("API response error:", response.status, errorData);
        throw new Error(`API error: ${response.statusText}`);
      }

      const data = await response.json() as { response?: string; error?: string };

      if (!data.response) {
        throw new Error(data.error || "No response received");
      }

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        content: data.response,
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (error) {
      console.error("Chat error:", error);
      const errorAssistantMessage: Message = {
        id: (Date.now() + 2).toString(),
        role: "assistant",
        content: "I’m having trouble responding right now. Please try again in a moment, or contact our team directly on WhatsApp at 0708688383 for quick assistance.",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, errorAssistantMessage]);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <>
      {/* Chat Button */}
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="fixed bottom-28 right-6 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg ring-2 ring-white/80 transition-all hover:scale-105"
        aria-label={isOpen ? "Close AI assistant" : "Open AI assistant"}
        title={isOpen ? "Close AI Assistant" : "AI Assistant"}
      >
        {isOpen ? (
          <X className="h-6 w-6" />
        ) : (
          <svg viewBox="0 0 64 64" className="h-7 w-7" fill="none" aria-hidden="true">
            <circle cx="32" cy="32" r="26" fill="rgba(255,255,255,0.15)" />
            <path d="M32 14L35.4 25.2L47 28.6L35.4 32L32 43.2L28.6 32L17 28.6L28.6 25.2L32 14Z" fill="white" />
            <path d="M48 16L49.8 20.2L54 22L49.8 23.8L48 28L46.2 23.8L42 22L46.2 20.2L48 16Z" fill="white" />
            <path d="M16 42L17.2 45.4L20.6 46.7L17.2 48L16 51.4L14.8 48L11.4 46.7L14.8 45.4L16 42Z" fill="white" />
          </svg>
        )}
      </button>

      {/* Chat Window */}
      {isOpen && (
        <div className="fixed bottom-24 right-6 z-50 w-96 max-w-[calc(100vw-24px)] rounded-lg border border-border bg-card shadow-xl flex flex-col h-[500px]">
          {/* Header */}
          <div className="flex items-center justify-between gap-2 border-b border-border bg-primary px-5 py-4 text-primary-foreground rounded-t-lg">
            <div className="flex items-center gap-2">
              <MessageSquare className="h-5 w-5" />
              <div>
                <h3 className="font-semibold text-sm">Confucius Institute Assistant</h3>
                <p className="text-xs opacity-90">Ask anything about events</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="Close AI assistant"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-xs rounded-lg px-4 py-2 text-sm ${
                    msg.role === "user"
                      ? "bg-primary text-primary-foreground rounded-br-none"
                      : "bg-muted text-foreground rounded-bl-none"
                  }`}
                >
                  {msg.content}
                </div>
              </div>
            ))}
            {isLoading && (
              <div className="flex justify-start">
                <div className="bg-muted text-foreground rounded-lg px-4 py-2 rounded-bl-none">
                  <div className="flex gap-1">
                    <div className="h-2 w-2 rounded-full bg-foreground animate-bounce" />
                    <div className="h-2 w-2 rounded-full bg-foreground animate-bounce" style={{ animationDelay: "0.1s" }} />
                    <div className="h-2 w-2 rounded-full bg-foreground animate-bounce" style={{ animationDelay: "0.2s" }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={handleSendMessage} className="border-t border-border p-4 bg-card rounded-b-lg">
            <div className="flex gap-2">
              <Input
                placeholder="Ask anything..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isLoading}
                className="flex-1"
              />
              <Button
                type="submit"
                disabled={isLoading || !input.trim()}
                size="sm"
                className="px-3"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}
