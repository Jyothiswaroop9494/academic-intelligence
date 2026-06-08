import { useState, useRef, useEffect } from 'react'
import axios from 'axios'

const feasibilityConfig = {
  easy: { bg: '#0a2918', border: '#1D9E75', text: '#4ade80', glow: 'rgba(29,158,117,0.15)', label: 'Achievable' },
  moderate: { bg: '#1e1600', border: '#EF9F27', text: '#fbbf24', glow: 'rgba(239,159,39,0.15)', label: 'Challenging' },
  hard: { bg: '#200a0a', border: '#e24b4a', text: '#f87171', glow: 'rgba(226,75,74,0.15)', label: 'Very Difficult' },
  impossible: { bg: '#180808', border: '#7f1d1d', text: '#ef4444', glow: 'rgba(127,29,29,0.15)', label: 'Extremely Hard' }
}

function StructuredResponse({ data }) {
  const f = feasibilityConfig[data.snapshot?.feasibilityLevel] || feasibilityConfig.hard

  return (
    <div className="structured">

      <div className="hero-snapshot" style={{
        background: f.bg,
        border: `1.5px solid ${f.border}`,
        boxShadow: `0 0 24px ${f.glow}`
      }}>
        <div className="hero-label">Recovery Snapshot</div>
        <div className="hero-grades">
          <div className="hero-grade-block">
            <div className="hero-grade-label">Current</div>
            <div className="hero-grade-value">{data.snapshot.currentGrade}</div>
          </div>
          <div className="hero-arrow">→</div>
          <div className="hero-grade-block">
            <div className="hero-grade-label">Target</div>
            <div className="hero-grade-value">{data.snapshot.targetGrade}</div>
          </div>
          <div className="hero-divider" />
          <div className="hero-grade-block">
            <div className="hero-grade-label">Feasibility</div>
            <div className="hero-feasibility" style={{
              color: f.text,
              background: f.bg,
              border: `1px solid ${f.border}`
            }}>{data.snapshot.feasibility}</div>
          </div>
        </div>
        <div className="hero-needed" style={{ borderColor: f.border }}>
          <span className="hero-needed-label">What you need</span>
          <span className="hero-needed-value" style={{ color: f.text }}>{data.snapshot.neededScore}</span>
        </div>
        <div className="hero-rec">{data.snapshot.recommendation}</div>
      </div>

      <div className="section-block">
        <div className="section-header">
          <span className="section-icon">📅</span>
          <span className="section-title">4-Week Plan</span>
        </div>
        <div className="plan-grid">
          {data.plan.map((w, i) => (
            <div key={i} className="plan-card">
              <div className="plan-week">{w.week}</div>
              <div className="plan-focus">{w.focus}</div>
              <div className="plan-action">
                {w.action.split('|').map((point, j) => (
                  <div key={j} className="plan-bullet">
                    <span className="plan-bullet-arrow">→</span>
                    <span>{point.trim()}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="section-block">
        <div className="section-header">
          <span className="section-icon">🎯</span>
          <span className="section-title">Priority Areas</span>
        </div>
        <div className="key-areas">
          {data.keyAreas.map((area, i) => (
            <div key={i} className="area-chip">{area}</div>
          ))}
        </div>
      </div>

      <div className="section-block">
        <div className="section-header">
          <span className="section-icon">💡</span>
          <span className="section-title">Strategic Insight</span>
        </div>
        <div className="insight-box">{data.insight}</div>
      </div>

      <div className="followup-msg">{data.followup}</div>
    </div>
  )
}

export default function App() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      type: 'text',
      content: 'Welcome to the FAU Academic Intelligence System. Tell me your current grades and what you are trying to achieve. Upload your syllabus PDF for exact dates and scores — or just type your situation and get an instant structured plan.'
    }
  ])
  const [input, setInput] = useState('')
  const [files, setFiles] = useState([])
  const [loading, setLoading] = useState(false)
  const [history, setHistory] = useState([])
  const bottomRef = useRef(null)
  const fileRef = useRef(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  const handleSend = async () => {
    if (!input.trim() && files.length === 0) return
    setLoading(true)

    const userDisplay = input + (files.length > 0 ? ` [${files.map(f => f.name).join(', ')}]` : '')
    setMessages(prev => [...prev, { role: 'user', type: 'text', content: userDisplay }])
    const sentInput = input
    setInput('')

    try {
      const formData = new FormData()
      formData.append('message', sentInput)
      formData.append('history', JSON.stringify(history))
      files.forEach(f => formData.append('syllabi', f))

      const res = await axios.post('http://localhost:3001/api/chat', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      })

      const { type, data } = res.data
      setMessages(prev => [...prev, { role: 'assistant', type, content: data }])
      setHistory(prev => [
        ...prev,
        { role: 'user', content: sentInput },
        { role: 'assistant', content: typeof data === 'string' ? data : JSON.stringify(data) }
      ])
      setFiles([])
    } catch {
      setMessages(prev => [...prev, {
        role: 'assistant', type: 'text',
        content: 'Something went wrong. Make sure your backend is running.'
      }])
    }
    setLoading(false)
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  return (
    <div className="page">
      <aside className="sidebar">
        <div className="logo-block">
          <div className="owl">🦉</div>
          <div>
            <div className="brand">Academic Intelligence</div>
            <div className="brand-sub">FAU Student System · HootHacks 2026</div>
          </div>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-label">What I help with</div>
          <div className="sidebar-item">📊 Grade recovery plans</div>
          <div className="sidebar-item">📅 Assignment prioritization</div>
          <div className="sidebar-item">📄 Syllabus analysis</div>
          <div className="sidebar-item">🎯 Study strategies</div>
          <div className="sidebar-item">💬 Any academic question</div>
        </div>

        <div className="sidebar-section">
          <div className="sidebar-label">How to use</div>
          <div className="sidebar-tip">Upload your syllabus PDF for exact dates and grade weights</div>
          <div className="sidebar-tip">Or just describe your situation and get an instant plan</div>
        </div>

        <div className="sidebar-footer">
          Powered by Claude AI<br />Built for FAU Students
        </div>
      </aside>

      <main className="main">
        <div className="topbar">
          <div className="topbar-title">FAU Academic Intelligence System</div>
          <div className="topbar-sub">Grades · Assignments · Study Plans · Academic Advice</div>
        </div>

        <div className="chat-area">
          {messages.map((msg, i) => (
            <div key={i} className={`msg-wrap ${msg.role}`}>
              <div className={`avatar ${msg.role}`}>
                {msg.role === 'assistant' ? '🦉' : '👤'}
              </div>
              <div className={`bubble ${msg.role}`}>
                {msg.role === 'assistant' && msg.type === 'structured'
                  ? <StructuredResponse data={msg.content} />
                  : typeof msg.content === 'string'
                    ? msg.content.split('\n').filter(l => l.trim()).map((line, j) => (
                        <p key={j}>{line}</p>
                      ))
                    : null
                }
              </div>
            </div>
          ))}

          {loading && (
            <div className="msg-wrap assistant">
              <div className="avatar assistant">🦉</div>
              <div className="bubble assistant typing">
                <span /><span /><span />
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {files.length > 0 && (
          <div className="file-bar">
            {files.map((f, i) => (
              <div key={i} className="file-chip">
                <span>📄</span>
                <span className="file-name">{f.name}</span>
                <button onClick={() => setFiles(files.filter((_, idx) => idx !== i))}>×</button>
              </div>
            ))}
          </div>
        )}

        <div className="input-bar">
          <button className="pdf-btn" onClick={() => fileRef.current.click()}>
            📎 Upload Syllabus
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".pdf"
            multiple
            style={{ display: 'none' }}
            onChange={e => setFiles(Array.from(e.target.files))}
          />
          <textarea
            placeholder="e.g. I have 55% in Calculus, I need to pass with a C, 3 weeks left..."
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={handleKey}
            rows={1}
          />
          <button className="send-btn" onClick={handleSend} disabled={loading}>
            {loading ? '...' : 'Send'}
          </button>
        </div>
      </main>
    </div>
  )
}