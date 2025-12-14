import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Users, MessageCircle, Bell, LogOut, Menu, X, UserPlus, Check, XIcon } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useConversations } from '@/hooks/useConversations';
import { useMessages } from '@/hooks/useMessages';
import { useChatRequests } from '@/hooks/useChatRequests';
import { useUsers } from '@/hooks/useUsers';
import { useNotificationSound } from '@/hooks/useNotificationSound';
import { ConversationItem } from '@/components/chat/ConversationItem';
import { MessageList } from '@/components/chat/MessageList';
import { ChatInput } from '@/components/chat/ChatInput';
import { AvatarDisplay } from '@/components/chat/AvatarDisplay';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const Chat = () => {
  const navigate = useNavigate();
  const { user, profile, loading: authLoading, signOut } = useAuth();
  const { conversations, loading: convsLoading } = useConversations();
  const { pendingRequests, sentRequests, sendRequest, respondToRequest } = useChatRequests();
  const { users, searchUsers } = useUsers();
  const { toast } = useToast();
  const { playNotificationSound } = useNotificationSound();
  
  const [activeConversation, setActiveConversation] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('chats');

  const { messages, sendMessage, markAsRead, uploadFile } = useMessages(activeConversation);
  
  const activeConv = conversations.find(c => c.id === activeConversation);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    const totalUnread = conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0);
    if (totalUnread > 0 && document.hidden) {
      playNotificationSound();
    }
  }, [conversations, playNotificationSound]);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
    if (activeTab === 'discover') {
      searchUsers(e.target.value);
    }
  };

  const handleSendRequest = async (userId: string) => {
    const { error } = await sendRequest(userId);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: 'Request sent!', description: 'Waiting for acceptance' });
    }
  };

  const handleRespondToRequest = async (requestId: string, accept: boolean) => {
    const { error } = await respondToRequest(requestId, accept);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: accept ? 'Request accepted!' : 'Request declined' });
    }
  };

  const handleSendMessage = async (content: string, type?: 'text' | 'image' | 'file', fileUrl?: string, fileName?: string) => {
    await sendMessage(content, type, fileUrl, fileName);
  };

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center"><div className="neon-text text-2xl font-display animate-pulse">Loading...</div></div>;
  }

  return (
    <div className="h-screen flex overflow-hidden">
      {/* Sidebar */}
      <div className={cn(
        'flex flex-col glass-strong border-r border-border/30 transition-all duration-300',
        sidebarOpen ? 'w-80' : 'w-0 overflow-hidden',
        'md:relative absolute inset-y-0 left-0 z-50'
      )}>
        {/* Header */}
        <div className="p-4 border-b border-border/30">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-xl font-display font-bold neon-text">NexusChat</h1>
            <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(false)} className="md:hidden">
              <X className="w-5 h-5" />
            </Button>
          </div>
          <div className="flex items-center gap-3 mb-4">
            <AvatarDisplay src={profile?.avatar_url || null} alt={profile?.username || 'Me'} size="lg" isOnline showStatus />
            <div className="flex-1 min-w-0">
              <p className="font-medium truncate">{profile?.username}</p>
              <p className="text-xs text-muted-foreground truncate">{profile?.email}</p>
            </div>
            <Button variant="ghost" size="icon" onClick={signOut}><LogOut className="w-4 h-4" /></Button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input value={searchQuery} onChange={handleSearch} placeholder="Search..." className="pl-10 bg-muted/30" />
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col overflow-hidden">
          <TabsList className="grid grid-cols-3 m-4 bg-muted/30">
            <TabsTrigger value="chats" className="data-[state=active]:bg-primary/20"><MessageCircle className="w-4 h-4" /></TabsTrigger>
            <TabsTrigger value="requests" className="data-[state=active]:bg-primary/20 relative">
              <Bell className="w-4 h-4" />
              {pendingRequests.length > 0 && <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-primary text-xs flex items-center justify-center">{pendingRequests.length}</span>}
            </TabsTrigger>
            <TabsTrigger value="discover" className="data-[state=active]:bg-primary/20"><Users className="w-4 h-4" /></TabsTrigger>
          </TabsList>

          <TabsContent value="chats" className="flex-1 overflow-y-auto px-4 pb-4 scrollbar-thin m-0">
            {conversations.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No conversations yet</p>
            ) : (
              <div className="space-y-2">
                {conversations.map(conv => (
                  <ConversationItem key={conv.id} conversation={conv} isActive={conv.id === activeConversation} onClick={() => { setActiveConversation(conv.id); setSidebarOpen(false); }} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="requests" className="flex-1 overflow-y-auto px-4 pb-4 scrollbar-thin m-0 space-y-4">
            {pendingRequests.length === 0 ? (
              <p className="text-center text-muted-foreground py-8">No pending requests</p>
            ) : (
              pendingRequests.map(req => (
                <div key={req.id} className="glass p-3 rounded-xl flex items-center gap-3">
                  <AvatarDisplay src={req.sender?.avatar_url || null} alt={req.sender?.username || 'User'} size="md" />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{req.sender?.username}</p>
                    <p className="text-xs text-muted-foreground">Wants to chat</p>
                  </div>
                  <Button size="icon" variant="ghost" className="text-success" onClick={() => handleRespondToRequest(req.id, true)}><Check className="w-4 h-4" /></Button>
                  <Button size="icon" variant="ghost" className="text-destructive" onClick={() => handleRespondToRequest(req.id, false)}><XIcon className="w-4 h-4" /></Button>
                </div>
              ))
            )}
          </TabsContent>

          <TabsContent value="discover" className="flex-1 overflow-y-auto px-4 pb-4 scrollbar-thin m-0 space-y-2">
            {users.map(u => {
              const hasSent = sentRequests.some(r => r.receiver_id === u.id);
              const hasReceived = pendingRequests.some(r => r.sender_id === u.id);
              const hasConv = conversations.some(c => c.otherUser?.id === u.id);
              return (
                <div key={u.id} className="glass p-3 rounded-xl flex items-center gap-3">
                  <AvatarDisplay src={u.avatar_url} alt={u.username} size="md" isOnline={u.is_online} showStatus />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{u.username}</p>
                    <p className="text-xs text-muted-foreground">{u.is_online ? 'Online' : 'Offline'}</p>
                  </div>
                  {hasConv ? (
                    <span className="text-xs text-muted-foreground">Connected</span>
                  ) : hasSent ? (
                    <span className="text-xs text-muted-foreground">Pending</span>
                  ) : hasReceived ? (
                    <span className="text-xs text-primary">Accept request</span>
                  ) : (
                    <Button size="icon" variant="ghost" onClick={() => handleSendRequest(u.id)}><UserPlus className="w-4 h-4" /></Button>
                  )}
                </div>
              );
            })}
          </TabsContent>
        </Tabs>
      </div>

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col">
        {/* Chat Header */}
        <div className="p-4 glass-strong border-b border-border/30 flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => setSidebarOpen(true)} className={cn(sidebarOpen && 'md:hidden')}>
            <Menu className="w-5 h-5" />
          </Button>
          {activeConv ? (
            <>
              <AvatarDisplay src={activeConv.otherUser?.avatar_url || null} alt={activeConv.otherUser?.username || 'User'} size="md" isOnline={activeConv.otherUser?.is_online} showStatus />
              <div>
                <h2 className="font-display font-semibold">{activeConv.otherUser?.username}</h2>
                <p className="text-xs text-muted-foreground">{activeConv.otherUser?.is_online ? 'Online' : 'Offline'}</p>
              </div>
            </>
          ) : (
            <h2 className="font-display font-semibold text-muted-foreground">Select a conversation</h2>
          )}
        </div>

        {/* Messages */}
        {activeConversation ? (
          <>
            <MessageList messages={messages} onMarkAsRead={markAsRead} />
            <ChatInput onSendMessage={handleSendMessage} onUploadFile={uploadFile} disabled={!activeConversation} />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <div className="text-center">
              <MessageCircle className="w-16 h-16 mx-auto text-muted-foreground/30 mb-4" />
              <p className="text-muted-foreground">Select a conversation to start chatting</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Chat;
