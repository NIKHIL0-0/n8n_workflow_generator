import React, { useState, useRef, useEffect } from 'react';
import { Send, Settings, Sparkles, RefreshCw, Trash2, Cpu } from 'lucide-react';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: Date;
}

interface ChatPanelProps {
  messages: ChatMessage[];
  onSendPrompt: (prompt: string) => void;
  onSendRefinement: (refinement: string) => void;
  onClear: () => void;
  onOpenSettings: () => void;
  isLoading: boolean;
  hasActiveWorkflow: boolean;
}

export const ChatPanel: React.FC<ChatPanelProps> = ({
  messages,
  onSendPrompt,
  onSendRefinement,
  onClear,
  onOpenSettings,
  isLoading,
  hasActiveWorkflow
}) => {
  const [input, setInput] = useState<string>('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    // Scroll to bottom of chat on new message
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    if (hasActiveWorkflow) {
      onSendRefinement(input.trim());
    } else {
      onSendPrompt(input.trim());
    }
    setInput('');
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="chat-panel glass-card">
      <div className="chat-header">
        <div className="header-title">
          <Sparkles className="text-cyan pulse-glow" size={16} />
          <h3>n8n AI Architect</h3>
        </div>
        
        <div className="header-actions">
          <button className="icon-btn tooltip" onClick={onClear} title="Clear Conversation">
            <Trash2 size={16} />
          </button>
          <button className="icon-btn tooltip" onClick={onOpenSettings} title="Open Settings">
            <Settings size={16} />
          </button>
        </div>
      </div>

      <div className="chat-messages">
        {messages.length === 0 ? (
          <div className="chat-empty-state">
            <div className="empty-icon-wrapper">
              <Cpu size={32} className="text-cyan pulse-glow" />
            </div>
            <h4>Welcome to n8n AI Architect</h4>
            <p>Describe your automation goals in natural language. For example:</p>
            <div className="example-prompts">
              <button onClick={() => setInput("Sync new Google Calendar events to Telegram at 9 AM daily")}>
                "Sync Calendar events to Telegram daily..."
              </button>
              <button onClick={() => setInput("When a webhook is triggered, write a row in Google Sheets, summarize it with Gemini, and email via Gmail")}>
                "Summarize webhook leads to Sheet & Email..."
              </button>
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className={`message-bubble ${msg.sender}-bubble animate-fade-in`}>
              <div className="bubble-content">
                <p>{msg.text}</p>
              </div>
              <span className="bubble-time">
                {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          ))
        )}
        
        {isLoading && (
          <div className="message-bubble assistant-bubble loading-bubble">
            <div className="bubble-content">
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      <form className="chat-input-area" onSubmit={handleSubmit}>
        <textarea
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={
            isLoading 
              ? "Architect is thinking..." 
              : hasActiveWorkflow 
                ? "Request updates (e.g. 'Add a filter for emails from support')" 
                : "Describe your automation idea..."
          }
          disabled={isLoading}
          rows={2}
        />
        <button 
          type="submit" 
          className="send-btn" 
          disabled={!input.trim() || isLoading}
        >
          {isLoading ? <RefreshCw className="animate-spin" size={18} /> : <Send size={18} />}
        </button>
      </form>
    </div>
  );
};
