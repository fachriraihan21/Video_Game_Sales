import { useState } from 'react'
import { AlertCircle, Bot, ChevronDown, ChevronUp, Loader2, Sparkles } from 'lucide-react'
import GraphView from './GraphView'

const PROMPT_SUGGESTIONS = [
  'game petualangan dengan penjualan tinggi di Nintendo',
  'game RPG populer di PlayStation',
  'game olahraga terlaris sepanjang masa',
]

function renderInlineBold(text) {
  const parts = String(text).split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return <strong key={idx}>{part.slice(2, -2)}</strong>
    }
    return <span key={idx}>{part}</span>
  })
}

function FormattedAnswer({ text }) {
  const lines = String(text || '').split('\n')
  const blocks = []
  let bulletBuffer = []

  const flushBullets = (keyPrefix) => {
    if (bulletBuffer.length > 0) {
      blocks.push(
        <ul key={`${keyPrefix}-ul`} className="ai-answer-list">
          {bulletBuffer.map((item, idx) => (
            <li key={idx}>{renderInlineBold(item)}</li>
          ))}
        </ul>,
      )
      bulletBuffer = []
    }
  }

  lines.forEach((rawLine, idx) => {
    const line = rawLine.trim()
    if (!line) {
      flushBullets(`b-${idx}`)
      return
    }
    const bulletMatch = line.match(/^([-*]|\d+\.)\s+(.*)$/)
    if (bulletMatch) {
      bulletBuffer.push(bulletMatch[2])
      return
    }
    flushBullets(`p-${idx}`)
    if (line.startsWith('### ')) {
      blocks.push(<h5 key={`h-${idx}`}>{renderInlineBold(line.slice(4))}</h5>)
    } else if (line.startsWith('## ')) {
      blocks.push(<h4 key={`h-${idx}`}>{renderInlineBold(line.slice(3))}</h4>)
    } else {
      blocks.push(<p key={`p-${idx}`}>{renderInlineBold(line)}</p>)
    }
  })
  flushBullets('end')

  return <div className="ai-answer-body">{blocks}</div>
}

export default function SemanticSearchTab({
  modelName,
  groqConfigured,
  groqModel,
  nodeSizeBy,
  onNodeSizeChange,
  onSearch,
  results,
  loading,
  error,
}) {
  const [question, setQuestion] = useState('')
  const [topK, setTopK] = useState(8)
  const [useLlm, setUseLlm] = useState(true)
  const [warning, setWarning] = useState('')
  const [viewMode, setViewMode] = useState('cards')
  const [showLlmContext, setShowLlmContext] = useState(false)

  const submitQuery = (queryText) => {
    const trimmed = queryText.trim()
    if (!trimmed) {
      setWarning('Masukkan pertanyaan terlebih dahulu.')
      return
    }
    setWarning('')
    onSearch(trimmed, topK, groqConfigured ? useLlm : false)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    submitQuery(question)
  }

  const context = results?.context || []
  const graph = results?.graph || null
  const llm = results?.llm || null

  return (
    <div className="dashboard-stack">
      <section className="spotlight-card">
        <div className="spotlight-head">
          <div>
            <span className="eyebrow-tag">GRAPHRAG SEMANTIC ENGINE</span>
            <h3>Tanya Katalog Game</h3>
          </div>
          <div className="badge-pair">
            <span className="model-badge mono">{modelName} · 384D</span>
            <span className={`model-badge mono ${groqConfigured ? 'groq-ready' : ''}`}>
              {groqConfigured ? `Groq · ${groqModel}` : 'Groq belum dikonfigurasi'}
            </span>
          </div>
        </div>

        <form className="spotlight-form" onSubmit={handleSubmit}>
          <div className="spotlight-input-wrap">
            <Sparkles size={18} className="spotlight-icon" />
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Contoh: game petualangan dengan penjualan tinggi di Nintendo..."
            />
            <button type="submit" className="btn-glow" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 size={16} className="spin" />
                  <span>Memproses...</span>
                </>
              ) : (
                <span>Cari Game</span>
              )}
            </button>
          </div>

          <div className="spotlight-controls">
            <div className="prompt-chips">
              <span className="chip-prefix">Coba:</span>
              {PROMPT_SUGGESTIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  className="prompt-chip"
                  onClick={() => {
                    setQuestion(item)
                    submitQuery(item)
                  }}
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="spotlight-right-controls">
              {groqConfigured && (
                <label className="ai-toggle">
                  <input
                    type="checkbox"
                    checked={useLlm}
                    onChange={(e) => setUseLlm(e.target.checked)}
                  />
                  <span>Jawaban AI Groq</span>
                </label>
              )}

              <label className="inline-slider">
                <span>Top K</span>
                <input
                  type="range"
                  min={3}
                  max={20}
                  value={topK}
                  onChange={(e) => setTopK(Number(e.target.value))}
                />
                <strong className="mono">{topK}</strong>
              </label>
            </div>
          </div>
        </form>
      </section>

      {warning && (
        <div className="banner banner-warning">
          <AlertCircle size={16} />
          <span>{warning}</span>
        </div>
      )}

      {error && (
        <div className="banner banner-error">
          <AlertCircle size={16} />
          <span>{error}</span>
        </div>
      )}

      {llm && (
        <section className="ai-answer-card">
          <div className="ai-answer-head">
            <div className="ai-answer-title">
              <div className="ai-avatar">
                <Bot size={18} />
              </div>
              <div>
                <span className="eyebrow-tag">GROQ GRAPHRAG SYNTHESIS</span>
                <h4>Jawaban AI berdasarkan Graph Neo4j</h4>
              </div>
            </div>
            <div className="badge-pair">
              <span className="model-badge mono">{llm.model}</span>
              {llm.usage?.total_tokens && (
                <span className="model-badge mono">{llm.usage.total_tokens} tokens</span>
              )}
            </div>
          </div>

          {llm.error ? (
            <div className="banner banner-warning">
              <AlertCircle size={16} />
              <span>{llm.error}</span>
            </div>
          ) : (
            <FormattedAnswer text={llm.answer} />
          )}
        </section>
      )}

      {context.length > 0 && (
        <>
          <div className="section-toolbar">
            <div>
              <h4>Hasil Paling Relevan ({context.length})</h4>
              <p>Diurutkan berdasarkan kemiripan vektor semantik</p>
            </div>
            <div className="segmented-tabs">
              <button
                type="button"
                className={viewMode === 'cards' ? 'active' : ''}
                onClick={() => setViewMode('cards')}
              >
                Kartu
              </button>
              <button
                type="button"
                className={viewMode === 'table' ? 'active' : ''}
                onClick={() => setViewMode('table')}
              >
                Tabel
              </button>
            </div>
          </div>

          {viewMode === 'cards' ? (
            <div className="result-cards-grid">
              {context.map((row, idx) => (
                <article key={`${row.judul}-${row.rank ?? idx}`} className="result-card">
                  <div className="result-card-top">
                    <span className="rank-pill mono">#{row.rank ?? idx + 1}</span>
                    <span className="score-pill mono">
                      Score {row.vectorScore ?? '-'}
                    </span>
                  </div>
                  <h4>{row.judul}</h4>
                  <div className="tag-row">
                    <span className="tag-pill">{row.genre}</span>
                    <span className="tag-pill">{row.platform}</span>
                    <span className="tag-pill">{row.publisher}</span>
                  </div>
                  <div className="result-stats">
                    <div>
                      <span>Tahun</span>
                      <strong>{row.tahun ?? '-'}</strong>
                    </div>
                    <div>
                      <span>Global Sales</span>
                      <strong>{row.globalSales ?? '-'}M</strong>
                    </div>
                    <div>
                      <span>Community</span>
                      <strong className="mono">{row.communityId ?? '-'}</strong>
                    </div>
                    <div>
                      <span>PageRank</span>
                      <strong className="mono">{row.pageRank ?? '-'}</strong>
                    </div>
                  </div>
                  <p className="result-context">{row.ragContext || '-'}</p>
                </article>
              ))}
            </div>
          ) : (
            <div className="table-shell">
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Game</th>
                    <th>Genre</th>
                    <th>Platform</th>
                    <th>Publisher</th>
                    <th>Tahun</th>
                    <th>Global Sales</th>
                    <th>Community</th>
                    <th>PageRank</th>
                    <th>Vector Score</th>
                    <th>Konteks</th>
                  </tr>
                </thead>
                <tbody>
                  {context.map((row, idx) => (
                    <tr key={`${row.judul}-${row.rank ?? idx}`}>
                      <td className="mono">{row.rank ?? '-'}</td>
                      <td className="cell-strong">{row.judul}</td>
                      <td>{row.genre}</td>
                      <td>{row.platform}</td>
                      <td>{row.publisher}</td>
                      <td>{row.tahun ?? '-'}</td>
                      <td>{row.globalSales ?? '-'}</td>
                      <td className="mono">{row.communityId ?? '-'}</td>
                      <td className="mono">{row.pageRank ?? '-'}</td>
                      <td className="cell-cyan mono">{row.vectorScore ?? '-'}</td>
                      <td className="cell-context">{row.ragContext || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="accordion-box">
            <button
              type="button"
              className="accordion-trigger"
              onClick={() => setShowLlmContext((prev) => !prev)}
            >
              <span>Lihat Konteks Mentah untuk LLM ({context.length})</span>
              {showLlmContext ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
            </button>
            {showLlmContext && (
              <div className="accordion-body">
                {context.map((item, idx) => (
                  <div key={`${item.judul}-ctx-${idx}`} className="llm-item">
                    <strong>{item.judul || 'Game'}</strong>
                    <p>{item.ragContext || 'Tidak ada profileText.'}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <section className="graph-section">
            <div className="section-toolbar">
              <div>
                <h4>Subgraph Hasil Pencarian</h4>
                <p>Klik node pada kanvas untuk melihat properti dan relasinya</p>
              </div>
            </div>
            <GraphView
              graph={graph}
              nodeSizeBy={nodeSizeBy}
              onNodeSizeChange={onNodeSizeChange}
              height={580}
            />
          </section>
        </>
      )}
    </div>
  )
}
