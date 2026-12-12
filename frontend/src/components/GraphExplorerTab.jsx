import { useState } from 'react'
import { AlertCircle, Info, Loader2, Network, Search } from 'lucide-react'
import GraphView from './GraphView'

const QUICK_TERMS = ['Mario', 'Pokemon', 'Zelda', 'Grand Theft Auto', 'FIFA']

export default function GraphExplorerTab({
  nodeSizeBy,
  onNodeSizeChange,
  onSearch,
  results,
  hasSearched,
  loading,
  error,
}) {
  const [term, setTerm] = useState('')
  const [limit, setLimit] = useState(12)
  const [warning, setWarning] = useState('')

  const runSearch = (queryTerm) => {
    const trimmed = queryTerm.trim()
    if (!trimmed) {
      setWarning('Masukkan nama game untuk dicari.')
      return
    }
    setWarning('')
    onSearch(trimmed, limit)
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    runSearch(term)
  }

  const games = results?.games || []
  const graph = results?.graph || null

  return (
    <div className="dashboard-stack">
      <section className="spotlight-card">
        <div className="spotlight-head">
          <div>
            <span className="eyebrow-tag">INTERACTIVE SUBGRAPH EXPLORER</span>
            <h3>Cari Game &amp; Telusuri Relasinya</h3>
          </div>
          <span className="model-badge mono">HAS_GENRE · ON_PLATFORM · SIMILAR_TO</span>
        </div>

        <form className="spotlight-form" onSubmit={handleSubmit}>
          <div className="spotlight-input-wrap">
            <Search size={18} className="spotlight-icon" />
            <input
              type="text"
              value={term}
              onChange={(e) => setTerm(e.target.value)}
              placeholder="Ketik judul game, misalnya: Mario, Zelda, Final Fantasy..."
            />
            <button type="submit" className="btn-glow" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 size={16} className="spin" />
                  <span>Memuat...</span>
                </>
              ) : (
                <>
                  <Network size={16} />
                  <span>Tampilkan Graph</span>
                </>
              )}
            </button>
          </div>

          <div className="spotlight-controls">
            <div className="prompt-chips">
              <span className="chip-prefix">Populer:</span>
              {QUICK_TERMS.map((item) => (
                <button
                  key={item}
                  type="button"
                  className="prompt-chip"
                  onClick={() => {
                    setTerm(item)
                    runSearch(item)
                  }}
                >
                  {item}
                </button>
              ))}
            </div>

            <label className="inline-slider">
              <span>Maks game</span>
              <input
                type="range"
                min={1}
                max={30}
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
              />
              <strong className="mono">{limit}</strong>
            </label>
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

      {games.length > 0 ? (
        <>
          <GraphView
            graph={graph}
            nodeSizeBy={nodeSizeBy}
            onNodeSizeChange={onNodeSizeChange}
            height={610}
          />

          <section className="bento-card">
            <div className="bento-head">
              <div>
                <h3>Game Ditemukan ({games.length})</h3>
                <p>Klik node pada kanvas graf di atas untuk memeriksa detail relasi</p>
              </div>
            </div>

            <div className="table-shell">
              <table className="modern-table">
                <thead>
                  <tr>
                    <th>Game</th>
                    <th>Tahun</th>
                    <th>Global Sales (M)</th>
                    <th>PageRank</th>
                    <th>Community</th>
                  </tr>
                </thead>
                <tbody>
                  {games.map((row, idx) => (
                    <tr key={`${row.name}-${idx}`}>
                      <td className="cell-strong">{row.name}</td>
                      <td>{row.year ?? '-'}</td>
                      <td>{row.globalSales ?? '-'}</td>
                      <td className="mono">
                        {row.pagerank !== null && row.pagerank !== undefined
                          ? Number(row.pagerank).toFixed(4)
                          : '-'}
                      </td>
                      <td className="mono">{row.communityId ?? '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        hasSearched &&
        !loading &&
        !error && (
          <div className="banner banner-info">
            <Info size={16} />
            <span>Tidak ada game yang cocok dengan pencarian.</span>
          </div>
        )
      )}
    </div>
  )
}
