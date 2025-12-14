import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { ConversationWithDetails, Message, Profile } from '@/types/database';

export const useConversations = () => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<ConversationWithDetails[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchConversations = useCallback(async () => {
    if (!user) return;

    try {
      const { data: participantData, error: participantError } = await supabase
        .from('conversation_participants')
        .select(`
          conversation_id,
          conversations!inner (
            id,
            created_at,
            updated_at
          )
        `)
        .eq('user_id', user.id);

      if (participantError) throw participantError;

      const conversationIds = participantData?.map(p => p.conversation_id) || [];

      if (conversationIds.length === 0) {
        setConversations([]);
        setLoading(false);
        return;
      }

      const { data: allParticipants, error: allParticipantsError } = await supabase
        .from('conversation_participants')
        .select(`
          id,
          conversation_id,
          user_id,
          joined_at,
          profiles!inner (
            id,
            username,
            email,
            avatar_url,
            is_online,
            last_seen
          )
        `)
        .in('conversation_id', conversationIds);

      if (allParticipantsError) throw allParticipantsError;

      const { data: messages, error: messagesError } = await supabase
        .from('messages')
        .select('*')
        .in('conversation_id', conversationIds)
        .order('created_at', { ascending: false });

      if (messagesError) throw messagesError;

      const { data: receipts, error: receiptsError } = await supabase
        .from('message_receipts')
        .select('*')
        .eq('user_id', user.id);

      if (receiptsError) throw receiptsError;

      const readMessageIds = new Set(receipts?.filter(r => r.read_at).map(r => r.message_id) || []);

      const conversationsWithDetails: ConversationWithDetails[] = participantData?.map(p => {
        const conversationMessages = messages?.filter(m => m.conversation_id === p.conversation_id) || [];
        const lastMessage = conversationMessages[0] as Message | undefined;
        
        const participants = allParticipants
          ?.filter(ap => ap.conversation_id === p.conversation_id)
          .map(ap => ({
            id: ap.id,
            conversation_id: ap.conversation_id,
            user_id: ap.user_id,
            joined_at: ap.joined_at,
            profile: ap.profiles as unknown as Profile,
          })) || [];

        const otherUser = participants.find(part => part.user_id !== user.id)?.profile;

        const unreadCount = conversationMessages.filter(
          m => m.sender_id !== user.id && !readMessageIds.has(m.id)
        ).length;

        return {
          id: p.conversation_id,
          created_at: (p.conversations as any).created_at,
          updated_at: (p.conversations as any).updated_at,
          participants,
          lastMessage,
          unreadCount,
          otherUser,
        };
      }) || [];

      conversationsWithDetails.sort((a, b) => {
        const aTime = a.lastMessage?.created_at || a.created_at;
        const bTime = b.lastMessage?.created_at || b.created_at;
        return new Date(bTime).getTime() - new Date(aTime).getTime();
      });

      setConversations(conversationsWithDetails);
    } catch (error) {
      console.error('Error fetching conversations:', error);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel('conversations-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'messages',
        },
        () => {
          fetchConversations();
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
          fetchConversations();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, fetchConversations]);

  return { conversations, loading, refetch: fetchConversations };
};
