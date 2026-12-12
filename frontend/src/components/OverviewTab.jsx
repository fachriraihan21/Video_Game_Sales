import { AlertCircle, Cpu, Gamepad2, Layers, Loader2, RefreshCw, TrendingUp } from 'lucide-react'

function formatInteger(value) {
  return Number(value || 0).toLocaleString('id-ID')
}

function formatSales(value) {
  return Number(value || 0).toLocaleString('id-ID', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
}

function formatFloat(value, digits = 4) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) return '-'
  return Number(value).toFixed(digits)
}

export default function OverviewTab({ data, loading, error, onRefresh }) {
  if (loading && !data) {
    return (
      <div className="loading-stage">
        <Loader2 size={22} className="spin" />
        <span>Memuat ringkasan analitik dari Neo4j...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="banner banner-error">
        <AlertCircle size={16} />
        <span>{error}</span>
      </div>
    )
  }

  const totals = data?.totals || {}
  const topGames = data?.topGames || []
  const genres = data?.genres || []
  const maxSales = topGames.length
    ? Math.max(...topGames.map((g) => Number(g.sales || 0)), 1)
    : 1
  const maxGenreGames = genres.length
    ? Math.max(...genres.map((item) => Number(item.games || 0)), 1)
    : 1
  const totalTopGenres = genres.reduce((acc, g) => acc + Number(g.games || 0), 0) || 1

  return (
    <div className="dashboard-stack">
      <div className="kpi-grid">
        <div className="kpi-card kpi-gold">
          <div className="kpi-head">
            <span>Total Katalog</span>
            <div className="kpi-icon"><Gamepad2 size={17} /></div>
          </div>
          <strong className="kpi-value">{formatInteger(totals.games)}</strong>
          <span className="kpi-sub">Node `:Game` aktif di graph</span>
        </div>

        <div className="kpi-card kpi-cyan">
          <div className="kpi-head">
            <span>Penjualan Global</span>
            <div className="kpi-icon"><TrendingUp size={17} /></div>
          </div>
          <strong className="kpi-value">{formatSales(totals.sales)}M</strong>
          <span className="kpi-sub">Akumulasi unit terjual (juta)</span>
        </div>

        <div className="kpi-card kpi-violet">
          <div className="kpi-head">
            <span>Kategori Genre</span>
            <div className="kpi-icon"><Layers size={17} /></div>
          </div>
          <strong className="kpi-value">{formatInteger(totals.genres)}</strong>
          <span className="kpi-sub">Klaster relasi `:HAS_GENRE`</span>
        </div>

        <div className="kpi-card kpi-emerald">
          <div className="kpi-head">
            <span>Ekosistem Platform</span>
            <div className="kpi-icon"><Cpu size={17} /></div>
          </div>
          <strong className="kpi-value">{formatInteger(totals.platforms)}</strong>
          <span className="kpi-sub">Konsol &amp; PC `:ON_PLATFORM`</span>
        </div>
      </div>

      <div className="bento-grid">
        <section className="bento-card">
          <div className="bento-head">
            <div>
              <h3>Top 10 Global Best-Sellers</h3>
              <p>Peringkat game dengan penjualan tertinggi beserta skor pengaruh PageRank</p>
            </div>
            <button
              type="button"
              className="btn-icon-soft"
              onClick={onRefresh}
              disabled={loading}
              title="Muat ulang data overview"
            >
              <RefreshCw size={15} className={loading ? 'spin' : ''} />
            </button>
          </div>

          <div className="leaderboard-list">
            {topGames.map((row, idx) => {
              const sales = Number(row.sales || 0)
              const barPct = Math.max((sales / maxSales) * 100, 4)
              return (
                <div key={`${row.name}-${idx}`} className="leader-row">
                  <span className={`rank-badge ${idx < 3 ? `top-${idx + 1}` : ''}`}>
                    {String(idx + 1).padStart(2, '0')}
                  </span>

                  <div className="leader-main">
                    <div className="leader-title-row">
                      <strong className="leader-name">{row.name}</strong>
                      <span className="year-pill">{row.year ?? 'N/A'}</span>
                    </div>
                    <div className="leader-bar-track">
                      <div className="leader-bar-fill" style={{ width: `${barPct}%` }} />
                    </div>
                  </div>

                  <div className="leader-metrics">
                    <strong className="sales-val">{formatFloat(row.sales, 2)}M</strong>
                    <span className="pr-pill mono">PR {formatFloat(row.pagerank, 3)}</span>
                  </div>
                </div>
              )
            })}
            {topGames.length === 0 && (
              <div className="empty-inline">Belum ada data game.</div>
            )}
          </div>
        </section>

        <section className="bento-card">
          <div className="bento-head">
            <div>
              <h3>Distribusi Genre Teratas</h3>
              <p>Top 10 genre dengan jumlah judul terbanyak</p>
            </div>
            {genres[0] && (
              <span className="highlight-pill">
                Dominan: {genres[0].genre}
              </span>
            )}
          </div>

          {genres.length > 0 ? (
            <div className="genre-bars">
              {genres.map((item) => {
                const count = Number(item.games || 0)
                const widthPct = Math.max((count / maxGenreGames) * 100, 4)
                const sharePct = ((count / totalTopGenres) * 100).toFixed(1)
                return (
                  <div key={item.genre} className="genre-row">
                    <div className="genre-meta">
                      <span className="genre-name">{item.genre}</span>
                      <span className="genre-stats mono">
                        {formatInteger(count)} <small>({sharePct}%)</small>
                      </span>
                    </div>
                    <div className="genre-track">
                      <div
                        className="genre-fill"
                        style={{ width: `${widthPct}%` }}
                        title={`${item.genre}: ${formatInteger(count)} game`}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="banner banner-info">
              <span>Belum ada data genre.</span>
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
