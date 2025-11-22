import { useState, useEffect, useRef } from 'react';
import { Send, Search, Paperclip, User, Check, CheckCheck, MessageCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import LoadingSpinner from '../components/LoadingSpinner';
import toast from 'react-hot-toast';

interface Teacher {
  id: string;
  name: string;
  subject?: string;
}

interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_name: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

interface ChatConversation {
  id: string;
  teacher_id: string;
  teacher_name: string;
  teacher_email: string;
  student_id: string;
  student_name: string;
  student_email: string;
  last_message: string;
  last_message_at: string;
  unread_by_student: number;
  unread_by_teacher: number;
  created_at: string;
  updated_at: string;
}

export default function Chat() {
  const { user } = useAuth();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [selectedConversation, setSelectedConversation] = useState<ChatConversation | null>(null);
  const [newMessage, setNewMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showTeacherList, setShowTeacherList] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    loadTeachersAndConversations();
  }, [user]);

  useEffect(() => {
    if (selectedConversation) {
      loadMessages(selectedConversation.id);
      subscribeToMessages(selectedConversation.id);
    }
  }, [selectedConversation]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const loadTeachersAndConversations = async () => {
    try {
      setIsLoading(true);

      // Try to load teachers from the teachers table (if created)
      let teachersData: Teacher[] = [];
      
      const { data: teachersFromTable, error: tableError } = await supabase
        .from('teachers')
        .select('id, name, email');

      if (!tableError && teachersFromTable && teachersFromTable.length > 0) {
        teachersData = teachersFromTable.map(t => ({
          id: t.id,
          name: t.name,
          subject: undefined
        }));
        console.log('Loaded teachers from table:', teachersData);
      } else {
        // Fallback: Try using RPC function
        console.log('Teachers table not found or empty, trying RPC function...');
        const { data: teachersFromRPC, error: rpcError } = await supabase
          .rpc('get_teachers');

        if (!rpcError && teachersFromRPC) {
          teachersData = teachersFromRPC.map((t: any) => ({
            id: t.id,
            name: t.name,
            subject: undefined
          }));
          console.log('Loaded teachers from RPC:', teachersData);
        } else {
          console.error('RPC Error:', rpcError);
          // Last fallback: Get unique teacher IDs from existing data
          console.log('Trying fallback: loading from teacher_materials...');
          const { data: materials } = await supabase
            .from('teacher_materials')
            .select('teacher_id')
            .limit(100);

          const { data: announcements } = await supabase
            .from('announcements')
            .select('teacher_id');

          const uniqueIds = [...new Set([
            ...(materials?.map(m => m.teacher_id) || []),
            ...(announcements?.map(a => a.teacher_id) || [])
          ])];

          teachersData = uniqueIds.map((id, idx) => ({
            id: id,
            name: `Teacher ${idx + 1}`,
            subject: undefined
          }));
          
          if (teachersData.length === 0) {
            toast.error('No teachers found. Please ask your admin to run CREATE_TEACHERS_VIEW.sql');
          }
        }
      }

      setTeachers(teachersData);

      // Load existing conversations
      const { data: conversationsData, error: conversationsError } = await supabase
        .from('chat_conversations')
        .select('*')
        .eq('student_id', user?.id)
        .order('updated_at', { ascending: false });

      if (conversationsError) {
        console.error('Error loading conversations:', conversationsError);
      } else {
        setConversations(conversationsData || []);
        console.log('Loaded conversations:', conversationsData);
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load chat data');
    } finally {
      setIsLoading(false);
    }
  };

  const startNewConversation = async (teacherId: string, teacherName: string) => {
    try {
      // Check if conversation already exists
      const existing = conversations.find(c => c.teacher_id === teacherId);
      if (existing) {
        setSelectedConversation(existing);
        setShowTeacherList(false);
        return;
      }

      // Get teacher email
      const teacher = teachers.find(t => t.id === teacherId);
      const teacherEmail = teacher?.id || '';

      // Create new conversation in database
      const { data, error } = await supabase
        .from('chat_conversations')
        .insert({
          teacher_id: teacherId,
          teacher_name: teacherName,
          teacher_email: teacherEmail,
          student_id: user?.id,
          student_name: user?.user_metadata?.name || user?.email || 'Student',
          student_email: user?.email || '',
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating conversation:', error);
        throw error;
      }

      setConversations([data, ...conversations]);
      setSelectedConversation(data);
      setShowTeacherList(false);
      toast.success(`Started chat with ${teacherName}`);
    } catch (error) {
      console.error('Error starting conversation:', error);
      toast.error('Failed to start conversation');
    }
  };

  const loadMessages = async (conversationId: string) => {
    try {
      const { data, error } = await supabase
        .from('chat_messages')
        .select('*')
        .eq('conversation_id', conversationId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setMessages(data || []);
      console.log('Loaded messages:', data);

      // Mark unread messages as read
      if (data && data.length > 0) {
        const unreadMessages = data.filter(m => m.sender_id !== user?.id && !m.is_read);
        if (unreadMessages.length > 0) {
          await supabase
            .from('chat_messages')
            .update({ is_read: true })
            .eq('conversation_id', conversationId)
            .neq('sender_id', user?.id)
            .eq('is_read', false);

          // Update conversation unread count
          await supabase
            .from('chat_conversations')
            .update({ unread_by_student: 0 })
            .eq('id', conversationId);
        }
      }
    } catch (error) {
      console.error('Error loading messages:', error);
    }
  };

  const subscribeToMessages = (conversationId: string) => {
    const channel = supabase
      .channel(`messages:${conversationId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as ChatMessage]);
          scrollToBottom();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newMessage.trim() || !selectedConversation) return;

    setIsSending(true);

    try {
      const { error } = await supabase
        .from('chat_messages')
        .insert({
          conversation_id: selectedConversation.id,
          sender_id: user?.id,
          sender_name: user?.user_metadata?.name || user?.email || 'Student',
          message: newMessage.trim(),
        });

      if (error) {
        console.error('Error sending message:', error);
        throw error;
      }

      setNewMessage('');
      toast.success('Message sent!');
    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
    } finally {
      setIsSending(false);
    }
  };

  const formatTime = (date: string) => {
    const d = new Date(date);
    return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  const filteredConversations = conversations.filter(conv =>
    conv.teacher_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredTeachers = teachers.filter(teacher =>
    teacher.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-4rem)] flex bg-gray-50">
      {/* Conversations/Teachers List */}
      <div className="w-full md:w-96 bg-white border-r border-gray-200 flex flex-col">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">Chat with Teachers</h2>
            <button
              onClick={() => setShowTeacherList(!showTeacherList)}
              className="px-3 py-1 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
            >
              {showTeacherList ? 'My Chats' : 'New Chat'}
            </button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
            <input
              type="text"
              placeholder={showTeacherList ? "Search teachers..." : "Search conversations..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto">
          {showTeacherList ? (
            // Teacher List
            filteredTeachers.length === 0 ? (
              <div className="p-8 text-center">
                <p className="text-gray-500">No teachers found</p>
              </div>
            ) : (
              filteredTeachers.map((teacher) => (
                <button
                  key={teacher.id}
                  onClick={() => startNewConversation(teacher.id, teacher.name)}
                  className="w-full p-4 flex items-center space-x-3 hover:bg-gray-50 transition-colors border-b border-gray-100"
                >
                  <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <User className="h-6 w-6 text-indigo-600" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-semibold text-gray-900">{teacher.name}</p>
                    <p className="text-sm text-gray-500">Teacher</p>
                  </div>
                </button>
              ))
            )
          ) : (
            // Conversations List
            filteredConversations.length === 0 ? (
              <div className="p-8 text-center">
                <MessageCircle className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-600 font-medium mb-2">No conversations yet</p>
                <p className="text-sm text-gray-500 mb-4">Start chatting with your teachers!</p>
                <button
                  onClick={() => setShowTeacherList(true)}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                >
                  Start New Chat
                </button>
              </div>
            ) : (
              filteredConversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => setSelectedConversation(conv)}
                  className={`w-full p-4 flex items-start space-x-3 hover:bg-gray-50 transition-colors border-b border-gray-100 ${
                    selectedConversation?.id === conv.id ? 'bg-indigo-50' : ''
                  }`}
                >
                  <div className="w-12 h-12 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                    <User className="h-6 w-6 text-indigo-600" />
                  </div>
                  <div className="flex-1 min-w-0 text-left">
                    <div className="flex justify-between items-start mb-1">
                      <p className="font-semibold text-gray-900 truncate">{conv.teacher_name}</p>
                      {conv.last_message_at && (
                        <span className="text-xs text-gray-500">{formatTime(conv.last_message_at)}</span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 truncate">{conv.last_message || 'No messages yet'}</p>
                    {conv.unread_by_student > 0 && (
                      <span className="inline-block mt-1 px-2 py-0.5 bg-indigo-600 text-white text-xs rounded-full">
                        {conv.unread_by_student}
                      </span>
                    )}
                  </div>
                </button>
              ))
            )
          )}
        </div>
      </div>

      {/* Chat Area */}
      <div className="flex-1 flex flex-col">
        {selectedConversation ? (
          <>
            {/* Chat Header */}
            <div className="p-4 bg-white border-b border-gray-200 flex items-center space-x-3">
              <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                <User className="h-6 w-6 text-indigo-600" />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">{selectedConversation.teacher_name}</h3>
                <p className="text-sm text-gray-500">Teacher</p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gray-50">
              {messages.length === 0 ? (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center">
                    <MessageCircle className="h-16 w-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No messages yet. Start the conversation!</p>
                  </div>
                </div>
              ) : (
                messages.map((message) => {
                  const isMyMessage = message.sender_id === user?.id;
                  return (
                    <div
                      key={message.id}
                      className={`flex ${isMyMessage ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                          isMyMessage
                            ? 'bg-indigo-600 text-white'
                            : 'bg-white text-gray-900 border border-gray-200'
                        }`}
                      >
                        <p className="text-sm">{message.message}</p>
                        <div className="flex items-center justify-end space-x-1 mt-1">
                          <span className={`text-xs ${isMyMessage ? 'text-indigo-200' : 'text-gray-500'}`}>
                            {formatTime(message.created_at)}
                          </span>
                          {isMyMessage && (
                            message.is_read ? (
                              <CheckCheck className="h-3 w-3 text-indigo-200" />
                            ) : (
                              <Check className="h-3 w-3 text-indigo-200" />
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input */}
            <form onSubmit={sendMessage} className="p-4 bg-white border-t border-gray-200">
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg"
                  title="Attach file (coming soon)"
                >
                  <Paperclip className="h-5 w-5" />
                </button>
                <input
                  type="text"
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
                <button
                  type="submit"
                  disabled={!newMessage.trim() || isSending}
                  className="p-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Send className="h-5 w-5" />
                </button>
              </div>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center bg-gray-50">
            <div className="text-center">
              <MessageCircle className="h-16 w-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600 font-medium mb-2">Welcome to Chat</p>
              <p className="text-gray-500">Select a conversation or start a new chat with a teacher</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
