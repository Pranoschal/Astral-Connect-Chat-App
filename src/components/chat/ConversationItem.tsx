import React from 'react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { ConversationWithDetails } from '@/types/database';
import { AvatarDisplay } from './AvatarDisplay';

interface ConversationItemProps {
  conversation: ConversationWithDetails;
  isActive: boolean;
  onClick: () => void;
}

export const ConversationItem: React.FC<ConversationItemProps> = ({
  conversation,
  isActive,
  onClick,
}) => {
  const otherUser = conversation.otherUser;
  const lastMessage = conversation.lastMessage;
  const unreadCount = conversation.unreadCount || 0;

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return format(date, 'HH:mm');
  };

  const getMessagePreview = () => {
    if (!lastMessage) return 'No messages yet';
    switch (lastMessage.content_type) {
      case 'image': return '📷 Image';
      case 'file': return '📎 File';
      default: return lastMessage.content || '';
    }
  };

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full p-3 flex items-center gap-3 rounded-xl transition-all duration-200',
        'hover:bg-muted/30 text-left',
        isActive && 'bg-primary/10 neon-border'
      )}
    >
      <AvatarDisplay
        src={otherUser?.avatar_url || null}
        alt={otherUser?.username || 'User'}
        size="lg"
        isOnline={otherUser?.is_online}
        showStatus
      />
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between">
          <h3 className="font-medium truncate">{otherUser?.username || 'Unknown'}</h3>
          {lastMessage && (
            <span className="text-xs text-muted-foreground">
              {formatTime(lastMessage.created_at)}
            </span>
          )}
        </div>
        <p className="text-sm text-muted-foreground truncate">{getMessagePreview()}</p>
      </div>
      {unreadCount > 0 && (
        <div className="w-5 h-5 rounded-full bg-primary flex items-center justify-center animate-pulse-glow">
          <span className="text-xs font-bold text-primary-foreground">{unreadCount}</span>
        </div>
      )}
    </button>
  );
};
