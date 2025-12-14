import React from 'react';
import { format, isToday, isYesterday } from 'date-fns';
import { FileIcon, ImageIcon, Download } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Message } from '@/types/database';
import { AvatarDisplay } from './AvatarDisplay';
import { MessageReceipt } from './MessageReceipt';
import { useAuth } from '@/contexts/AuthContext';

interface MessageBubbleProps {
  message: Message;
}

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const { user } = useAuth();
  const isOwn = message.sender_id === user?.id;

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    if (isToday(date)) {
      return format(date, 'HH:mm');
    } else if (isYesterday(date)) {
      return `Yesterday ${format(date, 'HH:mm')}`;
    }
    return format(date, 'MMM d, HH:mm');
  };

  const isRead = message.receipts?.some(r => r.read_at !== null) || false;

  const renderContent = () => {
    switch (message.content_type) {
      case 'image':
        return (
          <div className="relative group">
            <img
              src={message.file_url || ''}
              alt="Shared image"
              className="max-w-[280px] rounded-lg cursor-pointer hover:opacity-90 transition-opacity"
              onClick={() => window.open(message.file_url || '', '_blank')}
            />
          </div>
        );
      case 'file':
        return (
          <a
            href={message.file_url || ''}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 p-3 rounded-lg bg-background/30 hover:bg-background/50 transition-colors"
          >
            <FileIcon className="w-8 h-8 text-primary" />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate">{message.file_name || 'File'}</p>
              <p className="text-xs text-muted-foreground">Click to download</p>
            </div>
            <Download className="w-4 h-4 text-muted-foreground" />
          </a>
        );
      default:
        return (
          <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
        );
    }
  };

  return (
    <div
      className={cn(
        'flex gap-3 animate-slide-up',
        isOwn ? 'flex-row-reverse' : 'flex-row'
      )}
    >
      {!isOwn && (
        <AvatarDisplay
          src={message.sender?.avatar_url || null}
          alt={message.sender?.username || 'User'}
          size="sm"
        />
      )}
      <div
        className={cn(
          'max-w-[70%] flex flex-col gap-1',
          isOwn ? 'items-end' : 'items-start'
        )}
      >
        <div
          className={cn(
            'px-4 py-2.5 rounded-2xl',
            isOwn
              ? 'bg-gradient-to-r from-primary/80 to-secondary/80 text-primary-foreground rounded-br-md'
              : 'glass rounded-bl-md'
          )}
        >
          {renderContent()}
        </div>
        <div className="flex items-center gap-2 px-1">
          <span className="text-xs text-muted-foreground">
            {formatTime(message.created_at)}
          </span>
          {isOwn && (
            <MessageReceipt isDelivered={true} isRead={isRead} />
          )}
        </div>
      </div>
    </div>
  );
};
