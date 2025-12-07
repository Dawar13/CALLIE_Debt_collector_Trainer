import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import brain from 'brain';
import { toast } from 'sonner';
import { Send, Loader2, X, User, Bot } from 'lucide-react';

interface Props {
  sessionId: string;
  personaName: string;
  personaDescription: string;
  onClose: () => void;
}

interface Message {
  role: 'agent' | 'borrower';
  content: string;
  timestamp?: string;
}

export default function ChatInterface({ sessionId, personaName, personaDescription, onClose }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isEnding, setIsEnding] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Load chat history on mount
  useEffect(() => {
    loadChatHistory();
  }, [sessionId]);

  const loadChatHistory = async () => {
    try {
      const response = await brain.get_chat_history({ sessionId });
      const data = await response.json();
      if (data.ok && data.messages) {
        setMessages(data.messages);
      }
    } catch (error) {
      console.error('Failed to load chat history:', error);
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || isSending) return;

    const userMessage = inputMessage.trim();
    setInputMessage('');
    setIsSending(true);

    // Add user message to UI immediately
    const newUserMessage: Message = {
      role: 'agent',
      content: userMessage,
    };
    setMessages(prev => [...prev, newUserMessage]);

    try {
      // Send to API and stream response
      const response = await brain.send_message({
        sessionId: sessionId,
        user_message: userMessage,
      });

      // Read streaming response
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let aiResponse = '';

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          aiResponse += chunk;

          // Update AI message in real-time
          setMessages(prev => {
            const lastMessage = prev[prev.length - 1];
            if (lastMessage && lastMessage.role === 'borrower') {
              // Update existing AI message
              return [
                ...prev.slice(0, -1),
                { ...lastMessage, content: aiResponse },
              ];
            } else {
              // Add new AI message
              return [...prev, { role: 'borrower', content: aiResponse }];
            }
          });
        }
      }

      console.log('✅ AI response received');
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/90 z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-4xl h-[80vh] flex flex-col bg-black border-orange-500/30">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-orange-500/30">
          <div>
            <h2 className="text-xl font-bold text-orange-500">
              Chat Training: {personaName}
            </h2>
            <p className="text-sm text-gray-400 mt-1">{personaDescription}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="border-green-500/50 text-green-400">
              Active
            </Badge>
            <Button
              variant="ghost"
              size="icon"
              onClick={onClose}
              className="text-gray-400 hover:text-white"
            >
              <X className="h-5 w-5" />
            </Button>
          </div>
        </div>

        {/* Messages Area */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && (
            <div className="text-center text-gray-500 mt-8">
              <p>Start the conversation by introducing yourself to {personaName}</p>
            </div>
          )}

          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex gap-3 ${msg.role === 'agent' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.role === 'borrower' && (
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 rounded-full bg-orange-500/20 flex items-center justify-center">
                    <Bot className="h-4 w-4 text-orange-500" />
                  </div>
                </div>
              )}

              <div
                className={`max-w-[70%] rounded-lg p-3 ${
                  msg.role === 'agent'
                    ? 'bg-blue-600/20 text-blue-100'
                    : 'bg-orange-500/20 text-orange-100'
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
              </div>

              {msg.role === 'agent' && (
                <div className="flex-shrink-0">
                  <div className="w-8 h-8 rounded-full bg-blue-500/20 flex items-center justify-center">
                    <User className="h-4 w-4 text-blue-500" />
                  </div>
                </div>
              )}
            </div>
          ))}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        <div className="p-4 border-t border-orange-500/30">
          <div className="flex gap-2">
            <Textarea
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your message... (Press Enter to send, Shift+Enter for new line)"
              className="flex-1 bg-white/5 border-white/10 text-white resize-none"
              rows={2}
              disabled={isSending}
            />
            <div className="flex flex-col gap-2">
              <Button
                onClick={sendMessage}
                disabled={!inputMessage.trim() || isSending}
                className="bg-orange-500 hover:bg-orange-600 text-white"
              >
                {isSending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Practice your collection skills. Stay professional, empathetic, and compliant.
          </p>
        </div>
      </Card>
    </div>
  );
}
