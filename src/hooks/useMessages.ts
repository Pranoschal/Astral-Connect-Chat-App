import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Message, MessageReceipt } from '@/types/database';
import { useNotificationSound } from './useNotificationSound';

export const useMessages = (conversationId: string | null) => {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const { playNotificationSound } = useNotificationSound();

  const fetchMessages = useCallback(async () => {
    if (!conversationId || !user) return;

    try {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          sender:profiles!messages_sender_id_fkey (
            id,
            username,
            avatar_url,
            is_online
          ),
          receipts:message_receipts (*)
        `)
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (error) throw error;

      setMessages(data as Message[]);
    } catch (error) {
      console.error('Error fetching messages:', error);
    } finally {
      setLoading(false);
    }
  }, [conversationId, user]);

  useEffect(() => {
    fetchMessages();
  }, [fetchMessages]);

  useEffect(() => {
    if (!conversationId || !user) return;

    const channel = supabase
      .channel(`messages-${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          const newMessage = payload.new as Message;
          
          if (newMessage.sender_id !== user.id) {
            if (document.hidden) {
              playNotificationSound();
            }
          }
          
          fetchMessages();
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'message_receipts',
        },
        () => {
          fetchMessages();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [conversationId, user, fetchMessages, playNotificationSound]);

  const sendMessage = async (content: string, contentType: 'text' | 'image' | 'file' = 'text', fileUrl?: string, fileName?: string) => {
    if (!conversationId || !user) return { error: new Error('Not ready') };

    try {
      const { data, error } = await supabase
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: user.id,
          content,
          content_type: contentType,
          file_url: fileUrl || null,
          file_name: fileName || null,
        })
        .select()
        .single();

      if (error) throw error;

      const { data: participants } = await supabase
        .from('conversation_participants')
        .select('user_id')
        .eq('conversation_id', conversationId)
        .neq('user_id', user.id);

      if (participants) {
        for (const participant of participants) {
          await supabase
            .from('message_receipts')
            .insert({
              message_id: data.id,
              user_id: participant.user_id,
            });
        }
      }

      return { data, error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const markAsRead = async (messageId: string) => {
    if (!user) return;

    await supabase
      .from('message_receipts')
      .update({ read_at: new Date().toISOString() })
      .eq('message_id', messageId)
      .eq('user_id', user.id);
  };

  const uploadFile = async (file: File): Promise<{ url: string; name: string } | null> => {
    if (!user || !conversationId) return null;

    const fileExt = file.name.split('.').pop();
    const fileName = `${conversationId}/${Date.now()}-${file.name}`;

    const { error: uploadError } = await supabase.storage
      .from('chat-files')
      .upload(fileName, file);

    if (uploadError) {
      console.error('File upload error:', uploadError);
      return null;
    }

    const { data: { publicUrl } } = supabase.storage
      .from('chat-files')
      .getPublicUrl(fileName);

    return { url: publicUrl, name: file.name };
  };

  return { messages, loading, sendMessage, markAsRead, uploadFile, refetch: fetchMessages };
};
