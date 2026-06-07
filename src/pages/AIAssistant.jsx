import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { 
  Send, 
  Bot, 
  Sparkles, 
  MessageSquare, 
  Award, 
  AlertCircle, 
  Compass, 
  ArrowLeft, 
  Brain, 
  HelpCircle,
  Clock,
  CornerDownLeft,
  ChevronRight
} from 'lucide-react';
import { aiService } from '../services/api';

export default function AIAssistant() {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  // Suggested preset questions
  const suggestions = [
    {
      title: "Bala Pritam Profile",
      question: "What happened at Bala Pritam Electronics?",
      desc: "Retrieve timeline, remarks & contact data",
      icon: <HelpCircle size={16} color="rgb(var(--primary))" />
    },
    {
      title: "Interested Stores",
      question: "Which stores are interested in AMC?",
      desc: "Lists all warm showrooms in interested status",
      icon: <Compass size={16} color="rgb(245, 158, 11)" />
    },
    {
      title: "High Potential Outlets",
      question: "Which stores have high potential?",
      desc: "Display high growth secondary sales leaders",
      icon: <Award size={16} color="rgb(129, 140, 248)" />
    },
    {
      title: "Neglected Accounts",
      question: "Which stores have not been visited in 30 days?",
      desc: "Find long-neglected outlets needing visits",
      icon: <AlertCircle size={16} color="rgb(239, 68, 68)" />
    }
  ];

  // Auto-scroll chat history
  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSendMessage = async (textToSend) => {
    const query = textToSend.trim();
    if (!query) return;

    // Append user message
    const userMsgId = Date.now().toString();
    setMessages(prev => [...prev, { id: userMsgId, sender: 'user', text: query }]);
    setInputText('');
    setLoading(true);

    try {
      // Query backend AI service
      const res = await aiService.askQuestion(query);
      
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: res.answer,
        mode: res.mode
      }]);
    } catch (err) {
      setMessages(prev => [...prev, {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: `❌ **Failed to retrieve answers:** ${err.response?.data?.message || err.message || 'The CRM service is offline.'}`,
        mode: 'Error Handler'
      }]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (inputText.trim()) {
      handleSendMessage(inputText);
    }
  };

  // Advanced, premium Markdown-to-HTML parser
  const renderResponse = (text) => {
    if (!text) return null;

    const lines = text.split('\n');
    let isTable = false;
    let tableHeaders = [];
    let tableRows = [];
    const elements = [];
    let listItems = [];

    const flushList = (key) => {
      if (listItems.length > 0) {
        elements.push(
          <ul key={`list-${key}`} style={{ paddingLeft: '1.5rem', marginBottom: '1rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            {listItems.map((item, idx) => (
              <li key={idx} style={{ fontSize: '0.875rem', color: 'var(--text-main)' }}>{item}</li>
            ))}
          </ul>
        );
        listItems = [];
      }
    };

    const flushTable = (key) => {
      if (isTable) {
        elements.push(
          <div key={`table-container-${key}`} className="table-container fade-in" style={{ marginBottom: '1.25rem', overflowX: 'auto', border: '1px solid var(--border)' }}>
            <table className="table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.825rem' }}>
              <thead>
                <tr style={{ background: 'rgba(99, 102, 241, 0.08)' }}>
                  {tableHeaders.map((h, idx) => (
                    <th key={idx} style={{ padding: '0.75rem 1rem', textTransform: 'uppercase', color: 'var(--text-muted)', borderBottom: '1px solid var(--border)', textAlign: 'left', fontSize: '0.7rem', fontWeight: 700 }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {tableRows.map((row, rowIdx) => (
                  <tr key={rowIdx} style={{ borderBottom: '1px solid var(--border)', background: rowIdx % 2 === 0 ? 'rgba(255,255,255,0.01)' : 'transparent' }}>
                    {row.map((cell, cellIdx) => (
                      <td key={cellIdx} style={{ padding: '0.75rem 1rem', color: 'var(--text-main)' }}>
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        isTable = false;
        tableHeaders = [];
        tableRows = [];
      }
    };

    // Parse inline bold syntax **bold** -> <strong>bold</strong> and `inline code`
    const parseFormatting = (lineText) => {
      let content = lineText;
      
      // Inline blockquotes > text
      const isQuote = content.startsWith('>');
      if (isQuote) {
        content = content.replace(/^>\s*/, '');
      }

      // Match bold syntax **text**
      const boldRegex = /\*\*(.*?)\*\*/g;
      const parts = [];
      let lastIdx = 0;
      let match;

      while ((match = boldRegex.exec(content)) !== null) {
        const precedingText = content.substring(lastIdx, match.index);
        
        // Push preceding formatted text
        if (precedingText) {
          parts.push(...parseInlineCode(precedingText));
        }

        // Push bold element
        parts.push(<strong key={match.index} style={{ fontWeight: 800, color: 'var(--text-main)' }}>{match[1]}</strong>);
        lastIdx = boldRegex.lastIndex;
      }

      const tailText = content.substring(lastIdx);
      if (tailText) {
        parts.push(...parseInlineCode(tailText));
      }

      if (isQuote) {
        return (
          <blockquote style={{
            borderLeft: '3px solid rgb(var(--primary))',
            paddingLeft: '0.75rem',
            margin: '0.5rem 0 1rem 0',
            fontStyle: 'italic',
            color: 'var(--text-muted)',
            fontSize: '0.85rem'
          }}>
            {parts}
          </blockquote>
        );
      }

      return parts;
    };

    // Helper for backtick `code` highlights
    const parseInlineCode = (inputTextStr) => {
      const codeRegex = /`(.*?)`/g;
      const results = [];
      let lastIdx = 0;
      let match;

      while ((match = codeRegex.exec(inputTextStr)) !== null) {
        const precedingText = inputTextStr.substring(lastIdx, match.index);
        if (precedingText) results.push(precedingText);

        results.push(
          <code key={match.index} style={{
            background: 'var(--bg-input)',
            border: '1px solid var(--border)',
            padding: '0.1rem 0.35rem',
            borderRadius: '6px',
            fontSize: '0.775rem',
            fontFamily: 'monospace',
            color: 'rgb(var(--primary))',
            fontWeight: 700
          }}>
            {match[1]}
          </code>
        );
        lastIdx = codeRegex.lastIndex;
      }

      const tailText = inputTextStr.substring(lastIdx);
      if (tailText) results.push(tailText);

      return results;
    };

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i].trim();

      // Detect table structures
      if (line.startsWith('|')) {
        flushList(i);
        const cells = line.split('|').map(c => c.trim()).filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
        
        // Skip separator line | :--- | :--- |
        if (cells.every(c => c.startsWith(':') || c.startsWith('-') || c === '')) {
          continue;
        }

        if (!isTable) {
          isTable = true;
          tableHeaders = cells.map(cell => parseFormatting(cell));
        } else {
          tableRows.push(cells.map(cell => parseFormatting(cell)));
        }
        continue;
      }

      // If it was a table, and the line is no longer a table line, flush it
      flushTable(i);

      // Detect Headers
      if (line.startsWith('### ')) {
        flushList(i);
        elements.push(<h3 key={i} style={{ fontSize: '1.15rem', color: 'var(--text-main)', fontWeight: 800, marginTop: '1rem', marginBottom: '0.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.25rem' }}>{parseFormatting(line.substring(4))}</h3>);
      } else if (line.startsWith('#### ')) {
        flushList(i);
        elements.push(<h4 key={i} style={{ fontSize: '0.95rem', color: 'var(--text-main)', fontWeight: 700, marginTop: '0.75rem', marginBottom: '0.35rem' }}>{parseFormatting(line.substring(5))}</h4>);
      }
      // Detect Bullet Lists
      else if (line.startsWith('* ') || line.startsWith('- ')) {
        listItems.push(parseFormatting(line.substring(2)));
      }
      // Standard Paragraph
      else if (line) {
        flushList(i);
        elements.push(<p key={i} style={{ fontSize: '0.875rem', lineHeight: '1.5', color: 'var(--text-muted)', marginBottom: '0.85rem' }}>{parseFormatting(line)}</p>);
      } else {
        flushList(i);
      }
    }

    // Flush any remaining active tables or lists
    flushList(lines.length);
    flushTable(lines.length);

    return elements;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', height: 'calc(100vh - 120px)', maxWidth: '1100px', margin: '0 auto', width: '100%' }}>
      
      {/* Header zone */}
      <div className="flex-between" style={{
        padding: '1.25rem 1.75rem',
        borderRadius: '20px',
        background: 'rgba(255, 255, 255, 0.01)',
        border: '1px solid var(--border)',
        backdropFilter: 'blur(12px)'
      }}>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <Link to="/" className="btn btn-secondary" style={{ padding: '0.45rem', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <ArrowLeft size={16} />
          </Link>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span className="badge badge-primary" style={{ fontSize: '0.625rem', padding: '0.2rem 0.5rem' }}>BETA MODULE</span>
              <span style={{ fontSize: '0.725rem', color: 'var(--text-muted)' }}>Northern Territory Engine</span>
            </div>
            <h2 style={{ margin: 0, fontSize: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              <Brain size={18} color="rgb(var(--primary))" /> My Personal Operations Assistant
            </h2>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-input)', padding: '0.5rem 1rem', borderRadius: '10px', border: '1px solid var(--border)' }}>
          <Bot size={16} color="rgb(16, 185, 129)" />
          <span style={{ fontSize: '0.775rem', fontWeight: 700, color: 'var(--text-main)' }}>Local Mongoose Semantic Model</span>
        </div>
      </div>

      {/* Main chat window container */}
      <div style={{ display: 'flex', flex: 1, gap: '1.5rem', minHeight: 0 }}>
        
        {/* Left Side: Chat Area */}
        <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '1.5rem', minWidth: 0 }}>
          
          {/* Scrollable messages log */}
          <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.5rem', paddingRight: '0.5rem', marginBottom: '1rem' }}>
            
            {messages.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem', padding: '0.25rem' }}>
                
                {/* Brand new Premium SaaS Introductory Card */}
                <div style={{
                  padding: '2rem',
                  borderRadius: '24px',
                  background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.05) 0%, rgba(255, 255, 255, 0.005) 100%)',
                  border: '1px solid rgba(139, 92, 246, 0.15)',
                  boxShadow: 'var(--shadow-sm)',
                  position: 'relative',
                  overflow: 'hidden'
                }}>
                  {/* Subtle Background Glow Orb */}
                  <div style={{
                    position: 'absolute',
                    top: '-50px',
                    right: '-50px',
                    width: '150px',
                    height: '150px',
                    borderRadius: '50%',
                    background: 'rgba(139, 92, 246, 0.12)',
                    filter: 'blur(40px)',
                    pointerEvents: 'none'
                  }}></div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.85rem' }}>
                    <span className="badge" style={{ backgroundColor: 'rgba(139, 92, 246, 0.15)', color: 'rgb(139, 92, 246)', fontSize: '0.65rem', fontWeight: 800, padding: '0.2rem 0.5rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      ⚡ Field Intelligence Engine Active
                    </span>
                  </div>

                  <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.25rem', letterSpacing: '-0.5px', lineHeight: '1.2' }}>
                    Welcome Back, Relationship Manager 👋
                  </h1>
                  <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'rgb(139, 92, 246)', marginBottom: '1rem', letterSpacing: '0.1px' }}>
                    Your personal field intelligence assistant
                  </h3>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.6', margin: 0, maxWidth: '620px' }}>
                    I help you manage store relationships, track follow-ups, review visit history, identify opportunities, and prioritize your daily actions across your territory.
                  </p>
                </div>

                {/* Suggested Capabilities Actions Section */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <h4 style={{ margin: 0, fontSize: '0.725rem', color: 'var(--text-muted)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    What can I help you with today?
                  </h4>

                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
                    gap: '1rem'
                  }}>
                    {[
                      { title: "📍 Today's Priorities", question: "Which stores should I visit today?", desc: "Plan today's store visits" },
                      { title: "📞 Pending Follow-ups", question: "Show stores pending follow-up this week.", desc: "Review pending follow-ups" },
                      { title: "🏪 Recent Store Visits", question: "Give me a summary of my recent showroom visits.", desc: "Summarize recent visits" },
                      { title: "📈 High Potential Stores", question: "Which high-potential stores have not been visited recently?", desc: "Identify high-potential opportunities" },
                      { title: "🎯 AMC Opportunities", question: "Which stores have shown interest in AMC?", desc: "Track AMC opportunities" },
                      { title: "📝 Last Visit Summary", question: "What happened during my last visit to Babaji Electronics?", desc: "Recall previous store discussions" }
                    ].map((card, idx) => (
                      <div
                        key={idx}
                        onClick={() => handleSendMessage(card.question)}
                        style={{
                          padding: '1.25rem',
                          borderRadius: '16px',
                          border: '1px solid var(--border)',
                          backgroundColor: 'var(--bg-input)',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.25rem',
                          transition: 'all 0.2s ease',
                          textAlign: 'left'
                        }}
                        className="quick-action-card"
                        onMouseEnter={(e) => {
                          e.currentTarget.style.borderColor = 'rgba(139, 92, 246, 0.4)';
                          e.currentTarget.style.transform = 'translateY(-2px)';
                          e.currentTarget.style.boxShadow = '0 4px 20px rgba(139, 92, 246, 0.08)';
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.borderColor = 'var(--border)';
                          e.currentTarget.style.transform = 'translateY(0)';
                          e.currentTarget.style.boxShadow = 'none';
                        }}
                      >
                        <span style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--text-main)' }}>{card.title}</span>
                        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', lineHeight: '1.4' }}>{card.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Example Questions Section */}
                <div style={{
                  padding: '1.25rem',
                  borderRadius: '16px',
                  border: '1px solid var(--border)',
                  backgroundColor: 'rgba(255, 255, 255, 0.003)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.75rem'
                }}>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Example Field Queries
                  </span>
                  
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {[
                      "Which stores should I visit today?",
                      "What happened during my last visit to Babaji Electronics?",
                      "Which stores have shown interest in AMC?",
                      "Show stores pending follow-up this week.",
                      "Which high-potential stores have not been visited recently?"
                    ].map((q, idx) => (
                      <div
                        key={idx}
                        onClick={() => handleSendMessage(q)}
                        style={{
                          fontSize: '0.75rem',
                          color: 'var(--text-main)',
                          padding: '0.65rem 0.85rem',
                          borderRadius: '8px',
                          backgroundColor: 'var(--bg-input)',
                          border: '1px solid var(--border)',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '8px'
                        }}
                        className="quick-action-card"
                        onMouseEnter={(e) => e.currentTarget.style.borderColor = 'rgba(139, 92, 246, 0.35)'}
                        onMouseLeave={(e) => e.currentTarget.style.borderColor = 'var(--border)'}
                      >
                        <ChevronRight size={12} color="rgb(139, 92, 246)" />
                        <span style={{ fontWeight: 500 }}>{q}</span>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            ) : (
              messages.map((msg) => (
                <div 
                  key={msg.id} 
                  style={{ 
                    display: 'flex', 
                    flexDirection: 'column', 
                    alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: '85%',
                    width: 'auto'
                  }}
                >
                  {/* Message Bubble */}
                  <div style={{
                    background: msg.sender === 'user' 
                      ? 'var(--gradient-primary)' 
                      : 'rgba(255, 255, 255, 0.01)',
                    border: msg.sender === 'user' 
                      ? 'none' 
                      : '1px solid var(--border)',
                    color: msg.sender === 'user' 
                      ? 'var(--text-inverse)' 
                      : 'var(--text-main)',
                    padding: '1.15rem 1.45rem',
                    borderRadius: msg.sender === 'user' 
                      ? '20px 20px 4px 20px' 
                      : '20px 20px 20px 4px',
                    boxShadow: msg.sender === 'user' 
                      ? '0 4px 16px rgba(99, 102, 241, 0.25)' 
                      : 'var(--shadow-sm)',
                    fontSize: '0.925rem'
                  }}>
                    {msg.sender === 'user' ? (
                      <p style={{ margin: 0, fontWeight: 500 }}>{msg.text}</p>
                    ) : (
                      renderResponse(msg.text)
                    )}
                  </div>

                  {/* Sub-label showing AI processing mode */}
                  {msg.sender === 'ai' && msg.mode && (
                    <span style={{ fontSize: '0.625rem', color: 'var(--text-muted)', marginTop: '0.35rem', marginLeft: '0.5rem', display: 'flex', alignItems: 'center', gap: '3px' }}>
                      ⚡ Process Engine: <span style={{ color: 'rgb(var(--primary))', fontWeight: 700 }}>{msg.mode}</span>
                    </span>
                  )}
                </div>
              ))
            )}

            {/* AI Typing loader */}
            {loading && (
              <div style={{ display: 'flex', flexDirection: 'column', alignSelf: 'flex-start' }}>
                <div style={{
                  background: 'rgba(255, 255, 255, 0.01)',
                  border: '1px solid var(--border)',
                  padding: '0.85rem 1.25rem',
                  borderRadius: '20px 20px 20px 4px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem'
                }}>
                  <div className="dot" style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'rgb(var(--primary))', animation: 'typingDot 1.4s infinite' }}></div>
                  <div className="dot" style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'rgb(var(--primary))', animation: 'typingDot 1.4s infinite 0.2s' }}></div>
                  <div className="dot" style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'rgb(var(--primary))', animation: 'typingDot 1.4s infinite 0.4s' }}></div>
                </div>
                <span style={{ fontSize: '0.625rem', color: 'var(--text-muted)', marginTop: '0.35rem', marginLeft: '0.5rem' }}>
                  Scanning MongoDB collections...
                </span>
                <style>{`
                  @keyframes typingDot {
                    0%, 100% { transform: translateY(0); opacity: 0.4; }
                    50% { transform: translateY(-4px); opacity: 1; }
                  }
                `}</style>
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Form input bar */}
          <form onSubmit={handleSubmit} style={{ display: 'flex', gap: '0.75rem', position: 'relative' }}>
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Ask a question about store sales, visit logs, AMC, contacts..."
              className="form-control"
              style={{
                margin: 0,
                paddingRight: '3.5rem',
                paddingTop: '0.95rem',
                paddingBottom: '0.95rem',
                borderRadius: '16px',
                fontSize: '0.9rem',
                background: 'var(--bg-input)'
              }}
              disabled={loading}
            />
            <button
              type="submit"
              disabled={loading || !inputText.trim()}
              className="btn btn-primary"
              style={{
                position: 'absolute',
                right: '0.5rem',
                top: '50%',
                transform: 'translateY(-50%)',
                padding: '0.5rem',
                borderRadius: '10px',
                width: '36px',
                height: '36px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: 'none'
              }}
            >
              <Send size={16} />
            </button>
          </form>
        </div>

        {/* Right Side: Suggestions sidebar (1/3 width) */}
        <div style={{ width: '320px', display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {/* Quick instructions box */}
          <div className="card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <h3 style={{ margin: 0, fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Brain size={16} color="rgb(var(--primary))" /> Relational AI Model
            </h3>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.775rem', lineHeight: '1.4' }}>
              This module operates on dynamic contextual graphs mapping showrooms to check-in remarks. You can query about operational status, specific showroom history, or neglected regions.
            </p>
          </div>

          {/* List of clickable preset suggestions */}
          <div className="card" style={{ flex: 1, padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <h3 style={{ margin: 0, fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.35rem', borderBottom: '1px solid var(--border)', paddingBottom: '0.5rem' }}>
              <HelpCircle size={16} color="rgb(16, 185, 129)" /> Suggested Prompts
            </h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', overflowY: 'auto' }}>
              {suggestions.map((s, idx) => (
                <div 
                  key={idx}
                  onClick={() => !loading && handleSendMessage(s.question)}
                  style={{
                    padding: '0.85rem 1rem',
                    borderRadius: '12px',
                    border: '1px solid var(--border)',
                    background: 'rgba(255,255,255,0.01)',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.25rem',
                    transition: 'all 0.25s ease',
                    textAlign: 'left'
                  }}
                  className="quick-action-card"
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    {s.icon}
                    <span style={{ fontSize: '0.775rem', fontWeight: 800, color: 'var(--text-main)' }}>{s.title}</span>
                  </div>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{s.desc}</span>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

    </div>
  );
}
