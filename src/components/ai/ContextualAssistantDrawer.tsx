import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { BuiltSimulationContext } from '../../engine/ai/contextBuilder.js';
import type { ExplanationResponse, ExplanationRecommendation } from '../../../api/_lib/explanationSchemas.js';
import { ExplanationEvidenceCard } from './ExplanationEvidenceCard.js';

interface MessageExchange {
  id: string;
  question: string;
  contextTitle: string;
  explanation: ExplanationResponse;
  timestamp: string;
}

interface ContextualAssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  activeContext: BuiltSimulationContext;
  onTriggerRecommendation: (suggestedPrompt: string) => void;
}

export const ContextualAssistantDrawer: React.FC<ContextualAssistantDrawerProps> = ({
  isOpen,
  onClose,
  activeContext,
  onTriggerRecommendation,
}) => {
  const [messages, setMessages] = useState<MessageExchange[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [isOpen, messages]);

  const handleCancel = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
  }, []);

  const handleSendQuestion = async (questionText: string) => {
    const q = questionText.trim();
    if (!q || isLoading) return;

    setIsLoading(true);
    setErrorMessage(null);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const res = await fetch('/api/explain-simulation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question: q,
          contextType: activeContext.contextType,
          contextData: activeContext.contextData,
        }),
        signal: controller.signal,
      });

      const data = await res.json() as {
        ok: boolean;
        explanation?: ExplanationResponse;
        error?: { message: string; category: string };
      };

      if (!res.ok || !data.ok || !data.explanation) {
        setErrorMessage(data.error?.message || 'Failed to generate explanation');
        return;
      }

      const newMsg: MessageExchange = {
        id: `msg-${Date.now()}`,
        question: q,
        contextTitle: activeContext.contextTitle,
        explanation: data.explanation,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, newMsg]);
      setInputValue('');
    } catch (err: unknown) {
      if ((err as Error)?.name === 'AbortError') {
        return;
      }
      setErrorMessage((err as Error)?.message || 'Network error communicating with explanation service');
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  if (!isOpen) return null;

  return (
    <div className="drawer-overlay" onClick={onClose}>
      <aside className="assistant-drawer" onClick={(e) => e.stopPropagation()}>
        {/* Drawer Header */}
        <div className="drawer-header">
          <div className="drawer-header-left">
            <div className="drawer-brand-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="2.4">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 16v-4" />
                <path d="M12 8h.01" />
              </svg>
            </div>
            <div className="drawer-titles">
              <div className="drawer-title-row">
                <h3 className="drawer-title">Simulation Intelligence</h3>
                <span className="drawer-badge-m7">M7 Analytical AI</span>
              </div>
              <span className="drawer-subtitle">
                Evidence-grounded causal diagnosis &bull; Gemini explains, TypeScript calculates
              </span>
            </div>
          </div>

          <button className="btn-close-drawer" onClick={onClose} aria-label="Close assistant">
            &times;
          </button>
        </div>

        {/* Current Context Pill Bar */}
        <div className="drawer-context-banner">
          <span className="context-label">Current Analysis Context:</span>
          <div className="context-chip-row">
            <span className="active-context-chip">{activeContext.contextTitle}</span>
            <span
              className="context-badge-metric"
              dangerouslySetInnerHTML={{ __html: activeContext.contextSummaryBadge }}
            />
          </div>
        </div>

        {/* Suggested Quick Questions */}
        <div className="suggested-queries-section">
          <span className="suggested-label">Suggested Inquiries for this Context:</span>
          <div className="suggested-chips-scroll">
            {activeContext.suggestedQuestions.map((q, i) => (
              <button
                key={i}
                className="suggested-query-chip"
                onClick={() => handleSendQuestion(q)}
                disabled={isLoading}
              >
                &ldquo;{q}&rdquo;
              </button>
            ))}
          </div>
        </div>

        {/* Message Thread Body */}
        <div className="drawer-messages-body">
          {messages.length === 0 ? (
            <div className="drawer-empty-state">
              <div className="empty-sparkle">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" strokeWidth="1.8">
                  <path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
                </svg>
              </div>
              <h4 className="empty-heading">Ask Anything About Simulation Results</h4>
              <p className="empty-desc">
                Select a suggested question above or type an inquiry below. The assistant references verified calculation traces and mathematical proofs to explain outcomes.
              </p>
            </div>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className="exchange-group">
                {/* User Message Bubble */}
                <div className="user-query-bubble">
                  <div className="bubble-header">
                    <span className="bubble-author">You asked ({msg.contextTitle})</span>
                    <span className="bubble-time">{msg.timestamp}</span>
                  </div>
                  <p className="bubble-text">{msg.question}</p>
                </div>

                {/* Assistant Evidence Card */}
                <ExplanationEvidenceCard
                  explanation={msg.explanation}
                  onExecuteRecommendation={(rec: ExplanationRecommendation) => {
                    onClose();
                    onTriggerRecommendation(rec.suggestedPrompt);
                  }}
                />
              </div>
            ))
          )}

          {/* Loading State Spinner */}
          {isLoading && (
            <div className="drawer-loading-indicator">
              <span className="loading-spinner" />
              <span>Analyzing simulation traces and formulating evidence-grounded explanation...</span>
            </div>
          )}

          {/* Error Banner */}
          {errorMessage && (
            <div className="drawer-error-banner">
              <strong>Analysis Error:</strong> {errorMessage}
            </div>
          )}

          <div ref={scrollEndRef} />
        </div>

        {/* Input Footer */}
        <div className="drawer-input-footer">
          <div className="drawer-input-container">
            <textarea
              className="drawer-textarea"
              rows={2}
              placeholder="Ask an analytical question... (e.g. 'Why did my profit drop despite revenue growth?')"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSendQuestion(inputValue);
                }
              }}
              disabled={isLoading}
              maxLength={1000}
            />

            <div className="drawer-input-actions">
              <span className="drawer-char-count">{inputValue.length}/1000</span>
              {isLoading ? (
                <button className="btn-cancel-explanation" onClick={handleCancel}>
                  Cancel
                </button>
              ) : (
                <button
                  className="btn-submit-question"
                  onClick={() => handleSendQuestion(inputValue)}
                  disabled={!inputValue.trim() || isLoading}
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <line x1="22" y1="2" x2="11" y2="13" />
                    <polygon points="22 2 15 22 11 13 2 9 22 2" />
                  </svg>
                  <span>Ask AI</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};
