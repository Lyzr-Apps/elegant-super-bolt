'use client'

import { useState, useEffect, useRef } from 'react'
import { Send, Copy, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { ScrollArea } from '@/components/ui/scroll-area'

interface Message {
  id: string
  type: 'user' | 'bot'
  content: string
  timestamp: Date
}

const AGENT_ID = process.env.NEXT_PUBLIC_AGENT_ID || 'your-agent-id'

export default function HomePage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [hoveredMessageId, setHoveredMessageId] = useState<string | null>(null)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Auto-scroll to latest message
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' })
    }
  }, [messages])

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!input.trim() || isLoading) return

    // Add user message
    const userMessage: Message = {
      id: `user-${Date.now()}`,
      type: 'user',
      content: input,
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput('')
    setIsLoading(true)

    try {
      const response = await fetch('/api/agent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: input,
          agent_id: AGENT_ID,
          user_id: `user-${typeof window !== 'undefined' ? Date.now() : ''}`,
          session_id: `session-${typeof window !== 'undefined' ? Date.now() : ''}`,
        }),
      })

      const data = await response.json()

      if (data.success) {
        // Extract response text with multiple fallbacks
        const responseText =
          typeof data.response === 'string'
            ? data.response
            : data.response?.result ??
              data.response?.response ??
              data.response?.message ??
              (data.response && typeof data.response === 'object'
                ? JSON.stringify(data.response)
                : 'No response received')

        const botMessage: Message = {
          id: `bot-${Date.now()}`,
          type: 'bot',
          content: responseText,
          timestamp: new Date(),
        }

        setMessages((prev) => [...prev, botMessage])
      } else {
        const errorMessage: Message = {
          id: `bot-${Date.now()}`,
          type: 'bot',
          content: `Error: ${data.error || 'Failed to get response'}`,
          timestamp: new Date(),
        }
        setMessages((prev) => [...prev, errorMessage])
      }
    } catch (error) {
      const errorMessage: Message = {
        id: `bot-${Date.now()}`,
        type: 'bot',
        content: `Error: ${error instanceof Error ? error.message : 'Failed to connect'}`,
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleCopyMessage = (content: string, messageId: string) => {
    navigator.clipboard.writeText(content)
    setCopiedId(messageId)
    setTimeout(() => setCopiedId(null), 2000)
  }

  const formatTime = (date: Date): string => {
    return new Date(date).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    })
  }

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-slate-50 via-slate-50 to-slate-100">
      {/* Header */}
      <div className="border-b border-slate-200 bg-white shadow-sm">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <h1 className="text-2xl font-semibold text-slate-900">Chat Assistant</h1>
          <p className="text-sm text-slate-600 mt-1">
            Ask a question and get instant answers
          </p>
        </div>
      </div>

      {/* Messages Area */}
      <ScrollArea className="flex-1 px-4">
        <div className="max-w-4xl mx-auto py-6">
          {messages.length === 0 ? (
            // Welcome State
            <div className="flex items-center justify-center h-full min-h-[400px]">
              <Card className="p-8 text-center max-w-sm border-slate-200 bg-white">
                <div className="mb-4">
                  <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-slate-100">
                    <Send className="w-8 h-8 text-slate-600" />
                  </div>
                </div>
                <h2 className="text-xl font-semibold text-slate-900 mb-2">
                  Welcome to Chat Assistant
                </h2>
                <p className="text-slate-600">
                  Start a conversation by typing a message below. I'm here to help with any
                  questions you might have.
                </p>
              </Card>
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
                  onMouseEnter={() => setHoveredMessageId(message.id)}
                  onMouseLeave={() => setHoveredMessageId(null)}
                >
                  <div
                    className={`flex gap-2 max-w-xs lg:max-w-md xl:max-w-lg ${
                      message.type === 'user' ? 'flex-row-reverse' : 'flex-row'
                    }`}
                  >
                    {/* Message Bubble */}
                    <div
                      className={`rounded-lg px-4 py-3 break-words ${
                        message.type === 'user'
                          ? 'bg-blue-600 text-white rounded-br-none'
                          : 'bg-slate-100 text-slate-900 rounded-bl-none border border-slate-200'
                      }`}
                    >
                      <p className="text-sm leading-relaxed whitespace-pre-wrap">
                        {message.content}
                      </p>
                    </div>

                    {/* Copy Button (appears on hover for bot messages) */}
                    {message.type === 'bot' && hoveredMessageId === message.id && (
                      <button
                        onClick={() => handleCopyMessage(message.content, message.id)}
                        className="flex items-center justify-center w-8 h-8 rounded-md bg-slate-200 hover:bg-slate-300 text-slate-700 transition-colors flex-shrink-0"
                        title="Copy message"
                      >
                        {copiedId === message.id ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>

                  {/* Timestamp (appears on hover) */}
                  {hoveredMessageId === message.id && (
                    <div className="flex items-end ml-2">
                      <span className="text-xs text-slate-500">
                        {formatTime(message.timestamp)}
                      </span>
                    </div>
                  )}
                </div>
              ))}

              {/* Typing Indicator */}
              {isLoading && (
                <div className="flex justify-start">
                  <div className="bg-slate-100 text-slate-900 rounded-lg rounded-bl-none px-4 py-3 border border-slate-200">
                    <div className="flex gap-2">
                      <div className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" />
                      <div
                        className="w-2 h-2 rounded-full bg-slate-400 animate-bounce"
                        style={{ animationDelay: '0.1s' }}
                      />
                      <div
                        className="w-2 h-2 rounded-full bg-slate-400 animate-bounce"
                        style={{ animationDelay: '0.2s' }}
                      />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Input Area */}
      <div className="border-t border-slate-200 bg-white">
        <div className="max-w-4xl mx-auto px-4 py-4">
          <form onSubmit={handleSendMessage} className="flex gap-3">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  handleSendMessage(e as any)
                }
              }}
              placeholder="Ask a question..."
              className="flex-1 px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none overflow-hidden transition-all placeholder-slate-400 text-slate-900"
              style={{
                minHeight: '48px',
                maxHeight: '120px',
              }}
              rows={1}
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white transition-colors flex-shrink-0 mt-auto mb-1"
              title="Send message"
            >
              <Send className="w-5 h-5" />
            </button>
          </form>
          <p className="text-xs text-slate-500 mt-2">
            Press Enter to send, Shift+Enter for new line
          </p>
        </div>
      </div>
    </div>
  )
}
