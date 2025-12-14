import React from 'react';
import { cn } from '@/lib/utils';

interface AvatarDisplayProps {
  src: string | null;
  alt: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isOnline?: boolean;
  showStatus?: boolean;
  className?: string;
}

const sizeClasses = {
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-12 h-12',
  xl: 'w-16 h-16',
};

const statusSizeClasses = {
  sm: 'w-2 h-2',
  md: 'w-2.5 h-2.5',
  lg: 'w-3 h-3',
  xl: 'w-4 h-4',
};

export const AvatarDisplay: React.FC<AvatarDisplayProps> = ({
  src,
  alt,
  size = 'md',
  isOnline = false,
  showStatus = false,
  className,
}) => {
  const initials = alt.slice(0, 2).toUpperCase();

  return (
    <div className={cn('relative flex-shrink-0', className)}>
      <div
        className={cn(
          'rounded-full flex items-center justify-center font-display text-xs font-bold',
          'bg-gradient-to-br from-primary/20 to-secondary/20 border border-border/50',
          'overflow-hidden',
          sizeClasses[size]
        )}
      >
        {src ? (
          <img
            src={src}
            alt={alt}
            className="w-full h-full object-cover"
          />
        ) : (
          <span className="text-foreground/80">{initials}</span>
        )}
      </div>
      {showStatus && (
        <div
          className={cn(
            'absolute bottom-0 right-0 rounded-full border-2 border-background',
            statusSizeClasses[size],
            isOnline ? 'online-indicator' : 'offline-indicator'
          )}
        />
      )}
    </div>
  );
};
