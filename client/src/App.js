// client/src/App.js
import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import './App.css';

function App() {
  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationTitles, setConversationTitles] = useState({});
  const [typingText, setTypingText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef(null);
  const [displayedMarkdown, setDisplayedMarkdown] = useState('');

  // Scroll to bottom of messages
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Load conversations on mount
  useEffect(() => {
    const fetchConversations = async () => {
      try {
        const response = await axios.get('http://localhost:5000/api/conversations');
        setConversations(response.data);
        if (response.data.length > 0) {
          setActiveConversationId(response.data[0]._id);
        }
      } catch (error) {
        console.error('Error fetching conversations:', error);
      }
    };
    fetchConversations();
  }, []);

  // Load messages for active conversation
  useEffect(() => {
    if (!activeConversationId) {
      setMessages([]);
      return;
    }
    const fetchMessages = async () => {
      try {
        const response = await axios.get(`http://localhost:5000/api/conversations/${activeConversationId}/messages`);
        const formattedMessages = [];
        response.data.forEach(msg => {
          formattedMessages.push({
            text: msg.question,
            sender: 'user',
            timestamp: msg.timestamp
          });
          formattedMessages.push({
            text: msg.answer,
            sender: 'ai',
            timestamp: msg.timestamp
          });
        });
        setMessages(formattedMessages);
      } catch (error) {
        console.error('Error fetching messages:', error);
      }
    };
    fetchMessages();
  }, [activeConversationId]);

  // Create a new conversation
  const handleNewConversation = async () => {
    try {
      const response = await axios.post('http://localhost:5000/api/conversations', { title: 'New Conversation' });
      setConversations(prev => [response.data, ...prev]);
      setActiveConversationId(response.data._id);
      setMessages([]);
    } catch (error) {
      console.error('Error creating conversation:', error);
    }
  };

  // Delete a conversation
  const handleDeleteConversation = async (id) => {
    if (!window.confirm('Delete this conversation and all its messages?')) return;
    try {
      await axios.delete(`http://localhost:5000/api/conversations/${id}`);
      setConversations(prev => prev.filter(conv => conv._id !== id));
      if (activeConversationId === id) {
        // Switch to another conversation or clear
        const remaining = conversations.filter(conv => conv._id !== id);
        setActiveConversationId(remaining.length > 0 ? remaining[0]._id : null);
        setMessages([]);
      }
    } catch (error) {
      console.error('Error deleting conversation:', error);
    }
  };

  // Switch conversation
  const handleSwitchConversation = (id) => {
    setActiveConversationId(id);
  };

  // Update tab title after AI response
  const updateConversationTitle = async (id, newTitle) => {
    try {
      await axios.patch(`http://localhost:5000/api/conversations/${id}`, { title: newTitle });
      setConversations(prev => prev.map(conv => conv._id === id ? { ...conv, title: newTitle } : conv));
    } catch (error) {
      console.error('Error updating conversation title:', error);
    }
  };

  // Typing effect for AI response
  useEffect(() => {
    if (!isTyping || !typingText) return;
    let i = 0;
    const interval = setInterval(() => {
      setDisplayedMarkdown(prev => {
        if (i < typingText.length) {
          i++;
          return typingText.slice(0, i);
        } else {
          clearInterval(interval);
          setIsTyping(false);
          return typingText;
        }
      });
    }, 18);
    return () => clearInterval(interval);
  }, [isTyping, typingText]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim() || !activeConversationId) return;

    const userMessage = { text: input.trim(), sender: 'user', timestamp: new Date() };
    setMessages(prev => [...prev, userMessage]);
    const currentInput = input.trim();
    setInput('');
    setLoading(true);

    try {
      const response = await axios.post('http://localhost:5000/api/chat', {
        message: currentInput,
        conversationId: activeConversationId
      });
      // Typing effect for AI response
      setTypingText(response.data.message.content);
      setDisplayedMarkdown('');
      setIsTyping(true);
      const aiMessage = {
        text: response.data.message.content,
        sender: 'ai',
        timestamp: new Date()
      };
      setTimeout(() => {
        setMessages(prev => [...prev, aiMessage]);
      }, response.data.message.content.length * 18 + 300);
      // Auto-rename tab using first user message or AI summary
      if (messages.length === 0) {
        updateConversationTitle(activeConversationId, currentInput.slice(0, 32));
      } else if (response.data.message.content) {
        updateConversationTitle(activeConversationId, response.data.message.content.slice(0, 32));
      }
    } catch (error) {
      console.error('Error:', error);
      setMessages(prev => [...prev, {
        text: 'Sorry, I encountered an error while processing your request. Please try again.',
        sender: 'ai',
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="app">
      <div className="main-layout">
        <div className="sidebar">
          <div className="sidebar-header">
            <h2>Chats</h2>
            <button className="tab-new" onClick={handleNewConversation} title="New Conversation">+</button>
          </div>
          <div className="tabs-list">
            {conversations.map(conv => (
              <div
                key={conv._id}
                className={`tab-vertical${conv._id === activeConversationId ? ' active' : ''}`}
                onClick={() => handleSwitchConversation(conv._id)}
              >
                <span className="tab-title">{conv.title || 'Conversation'}</span>
                <button className="tab-delete" onClick={e => { e.stopPropagation(); handleDeleteConversation(conv._id); }} title="Delete">×</button>
              </div>
            ))}
          </div>
        </div>
        <div className="chat-container">
          <div className="chat-header">
            <h2>AI Chat Assistant</h2>
            <div className="status-indicator">
              <span className="status-dot"></span>
              Online
            </div>
          </div>
          <div className="messages-container">
            {messages.length === 0 && !loading && (
              <div className="welcome-message">
                <h3>Welcome to AI Chat!</h3>
                <p>Ask me anything and I'll do my best to help you.</p>
              </div>
            )}
            {messages.map((msg, index) => (
              <div key={index} className={`message-wrapper ${msg.sender}`}>
                <div className="message-avatar">{msg.sender === 'user' ? '👤' : '🤖'}</div>
                <div className="message-content">
                  {msg.sender === 'ai' ? (
                    <div className="message-text markdown">
                      <ReactMarkdown>{msg.text}</ReactMarkdown>
                    </div>
                  ) : (
                    <div className="message-text">{msg.text}</div>
                  )}
                  <div className="message-time">{new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</div>
                </div>
              </div>
            ))}
            {/* Typing effect for AI response */}
            {isTyping && (
              <div className="message-wrapper ai">
                <div className="message-avatar">🤖</div>
                <div className="message-content">
                  <div className="message-text markdown">
                    <ReactMarkdown>{displayedMarkdown}</ReactMarkdown>
                  </div>
                  <div className="typing-indicator">
                    <span></span><span></span><span></span>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
          <div className="input-container">
            <form onSubmit={handleSubmit} className="input-form">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder="Type your message here..."
                disabled={loading || !activeConversationId}
                rows="1"
              />
              <button type="submit" disabled={loading || !input.trim() || !activeConversationId}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
                  <path d="M22 2L11 13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                </svg>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;