import React, { useEffect, useRef } from 'react';
import { Message } from '@/types/database';
import { MessageBubble } from './MessageBubble';
import { useAuth } from '@/contexts/AuthContext';

interface MessageListProps {
  messages: Message[];
  onMarkAsRead: (messageId: string) => Promise<void>;
}

export const MessageList: React.FC<MessageListProps> = ({ messages, onMarkAsRead }) => {
  const { user } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [messages]);

  useEffect(() => {
    messages.forEach(msg => {
      if (msg.sender_id !== user?.id) {
        const receipt = msg.receipts?.find(r => r.user_id === user?.id);
        if (receipt && !receipt.read_at) {
          onMarkAsRead(msg.id);
        }
      }
    });
  }, [messages, user, onMarkAsRead]);

  return (
    <div ref={containerRef} className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
      {messages.map((message) => (
        <MessageBubble key={message.id} message={message} />
      ))}
    </div>
  );
};
