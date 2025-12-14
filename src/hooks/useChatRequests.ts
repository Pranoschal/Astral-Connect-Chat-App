import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { ChatRequest, Profile } from '@/types/database';

export const useChatRequests = () => {
  const { user } = useAuth();
  const [pendingRequests, setPendingRequests] = useState<ChatRequest[]>([]);
  const [sentRequests, setSentRequests] = useState<ChatRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRequests = useCallback(async () => {
    if (!user) return;

    try {
      const { data: received, error: receivedError } = await supabase
        .from('chat_requests')
        .select(`
          *,
          sender:profiles!chat_requests_sender_id_fkey (*)
        `)
        .eq('receiver_id', user.id)
        .eq('status', 'pending');

      if (receivedError) throw receivedError;

      const { data: sent, error: sentError } = await supabase
        .from('chat_requests')
        .select(`
          *,
          receiver:profiles!chat_requests_receiver_id_fkey (*)
        `)
        .eq('sender_id', user.id);

      if (sentError) throw sentError;

      setPendingRequests(received as ChatRequest[]);
      setSentRequests(sent as ChatRequest[]);
    } catch (error) {
      console.error('Error fetching chat requests:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('chat-requests-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'chat_requests',
        },
        () => {
          fetchRequests();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchRequests]);

  const sendRequest = async (receiverId: string) => {
    if (!user) return { error: new Error('Not authenticated') };

    try {
      const { data: existing } = await supabase
        .from('chat_requests')
        .select('*')
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${receiverId}),and(sender_id.eq.${receiverId},receiver_id.eq.${user.id})`)
        .single();

      if (existing) {
        return { error: new Error('Chat request already exists') };
      }

      const { error } = await supabase
        .from('chat_requests')
        .insert({
          sender_id: user.id,
          receiver_id: receiverId,
        });

      if (error) throw error;

      await fetchRequests();
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  const respondToRequest = async (requestId: string, accept: boolean) => {
    if (!user) return { error: new Error('Not authenticated') };

    try {
      const { data: request, error: fetchError } = await supabase
        .from('chat_requests')
        .select('*')
        .eq('id', requestId)
        .single();

      if (fetchError) throw fetchError;

      const { error: updateError } = await supabase
        .from('chat_requests')
        .update({ status: accept ? 'accepted' : 'rejected' })
        .eq('id', requestId);

      if (updateError) throw updateError;

      if (accept) {
        const { data: conversation, error: convError } = await supabase
          .from('conversations')
          .insert({})
          .select()
          .single();

        if (convError) throw convError;

        await supabase
          .from('conversation_participants')
          .insert([
            { conversation_id: conversation.id, user_id: request.sender_id },
            { conversation_id: conversation.id, user_id: request.receiver_id },
          ]);
      }

      await fetchRequests();
      return { error: null };
    } catch (error) {
      return { error: error as Error };
    }
  };

  return { pendingRequests, sentRequests, loading, sendRequest, respondToRequest, refetch: fetchRequests };
};
