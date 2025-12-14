import React from 'react';
import { Check, CheckCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MessageReceiptProps {
  isDelivered: boolean;
  isRead: boolean;
  className?: string;
}

export const MessageReceipt: React.FC<MessageReceiptProps> = ({
  isDelivered,
  isRead,
  className,
}) => {
  if (!isDelivered) return null;

  return (
    <div className={cn('flex items-center', className)}>
      {isRead ? (
        <CheckCheck className="w-4 h-4 text-primary" />
      ) : (
        <Check className="w-4 h-4 text-muted-foreground" />
      )}
    </div>
  );
};
