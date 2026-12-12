import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Database,
  Eye,
  EyeOff,
  Loader2,
  Network,
  Sparkles,
} from 'lucide-react'
import {
  connectNeo4j,
  disconnectNeo4j,
  fetchConfig,
  fetchOverview,
  runSemanticSearch,
  searchGames,
} from './api'
import ConnectionModal from './components/ConnectionModal'
import GraphExplorerTab from './components/GraphExplorerTab'
import OverviewTab from './components/OverviewTab'
import SemanticSearchTab from './components/SemanticSearchTab'
import SideNav from './components/SideNav'
import TopBar from './components/TopBar'
import './App.css'

export default function App() {
  const [uri, setUri] = useState('bolt://localhost:7687')
  const [username, setUsername] = useState('neo4j')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [hasDefaultPassword, setHasDefaultPassword] = useState(false)
  const [modelName, setModelName] = useState('intfloat/multilingual-e5-small')
  const [groqConfigured, setGroqConfigured] = useState(false)
  const [groqModel, setGroqModel] = useState('llama-3.3-70b-versatile')

  const [connected, setConnected] = useState(false)
  const [connecting, setConnecting] = useState(false)
  const [connectionError, setConnectionError] = useState('')
  const [indexStatus, setIndexStatus] = useState(null)
  const [connModalOpen, setConnModalOpen] = useState(false)

  const [nodeSizeBy, setNodeSizeBy] = useState('globalSales')
  const [activeTab, setActiveTab] = useState('overview')
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const [overviewData, setOverviewData] = useState(null)
  const [overviewLoading, setOverviewLoading] = useState(false)
  const [overviewError, setOverviewError] = useState('')

  const [semanticResults, setSemanticResults] = useState(null)
  const [semanticLoading, setSemanticLoading] = useState(false)
  const [semanticError, setSemanticError] = useState('')

  const [explorerResults, setExplorerResults] = useState(null)
  const [explorerSearched, setExplorerSearched] = useState(false)
  const [explorerLoading, setExplorerLoading] = useState(false)
  const [explorerError, setExplorerError] = useState('')

  const loadOverviewData = useCallback(async () => {
    setOverviewLoading(true)
    setOverviewError('')
    try {
      const data = await fetchOverview()
      setOverviewData(data)
    } catch (err) {
      setOverviewError(err.message || 'Gagal memuat overview.')
    } finally {
      setOverviewLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    fetchConfig()
      .then((cfg) => {
        if (!active) return
        setUri(cfg.uri || 'bolt://localhost:7687')
        setUsername(cfg.username || 'neo4j')
        setHasDefaultPassword(Boolean(cfg.hasDefaultPassword))
        setModelName(cfg.modelName || 'intfloat/multilingual-e5-small')
        setGroqConfigured(Boolean(cfg.groqConfigured))
        setGroqModel(cfg.groqModel || 'llama-3.3-70b-versatile')
        setConnected(Boolean(cfg.connected))
        setIndexStatus(cfg.indexStatus || null)
        if (cfg.connected) {
          loadOverviewData()
        }
      })
      .catch((err) => {
        if (!active) return
        setConnectionError(`Backend API belum siap: ${err.message}`)
      })
    return () => {
      active = false
    }
  }, [loadOverviewData])

  const handleConnect = async () => {
    setConnecting(true)
    setConnectionError('')
    try {
      const res = await connectNeo4j({
        uri,
        username,
        password,
        useEnvPassword: hasDefaultPassword && password === '',
      })
      setConnected(true)
      setIndexStatus(res.indexStatus || null)
      setConnModalOpen(false)
      await loadOverviewData()
    } catch (err) {
      setConnected(false)
      setIndexStatus(null)
      setConnectionError(err.message || 'Koneksi Neo4j gagal.')
    } finally {
      setConnecting(false)
    }
  }

  const handleDisconnect = async () => {
    setConnecting(true)
    try {
      await disconnectNeo4j()
    } finally {
      setConnected(false)
      setIndexStatus(null)
      setConnectionError('')
      setOverviewData(null)
      setSemanticResults(null)
      setExplorerResults(null)
      setExplorerSearched(false)
      setConnModalOpen(false)
      setConnecting(false)
    }
  }

  const handleSemanticSearch = async (question, topK, useLlm = true) => {
    setSemanticLoading(true)
    setSemanticError('')
    try {
      const data = await runSemanticSearch({ question, topK, nodeSizeBy, useLlm })
      setSemanticResults(data)
    } catch (err) {
      setSemanticError(err.message || 'Query GraphRAG gagal.')
    } finally {
      setSemanticLoading(false)
    }
  }

  const handleGameSearch = async (term, limit) => {
    setExplorerLoading(true)
    setExplorerError('')
    setExplorerSearched(true)
    try {
      const data = await searchGames({ term, limit, nodeSizeBy })
      setExplorerResults(data)
    } catch (err) {
      setExplorerError(err.message || 'Gagal mencari game.')
    } finally {
      setExplorerLoading(false)
    }
  }

  const handleQuickConnectSubmit = (event) => {
    event.preventDefault()
    handleConnect()
  }

  return (
    <div className={`app-root ${connected ? 'with-rail' : ''}`}>
      {connected && (
        <>
          <SideNav
            activeTab={activeTab}
            onTabChange={setActiveTab}
            mobileOpen={mobileNavOpen}
            onCloseMobile={() => setMobileNavOpen(false)}
          />
          {mobileNavOpen && (
            <div
              className="rail-backdrop"
              onClick={() => setMobileNavOpen(false)}
              aria-hidden="true"
            />
          )}
        </>
      )}

      <div className="app-workspace">
        <TopBar
          connected={connected}
          activeTab={activeTab}
          indexStatus={indexStatus}
          uri={uri}
          onOpenConnection={() => setConnModalOpen(true)}
          onOpenMobileNav={() => setMobileNavOpen(true)}
        />

        <main className="page-container">
        {!connected ? (
          <div className="landing-grid">
            <section className="landing-hero">
              <div className="hero-badge-row">
                <span className="pill-cyan">NEO4J GRAPH + VECTOR ATLAS</span>
                <span className="pill-mono mono">384D E5-SMALL</span>
              </div>

              <h1>
                Jelajahi Ekosistem Game dalam{' '}
                <span className="gradient-text">Satu Peta Graf Interaktif.</span>
              </h1>

              <p className="hero-sub">
                Temukan pola tersembunyi di balik 16.000+ data penjualan game. Gabungkan analitik
                GDS (PageRank &amp; Community), pencarian semantik GraphRAG, dan visualisasi relasi
                secara real-time.
              </p>

              <div className="landing-features">
                <div className="feature-tile">
                  <div className="tile-icon cyan"><BarChart3 size={18} /></div>
                  <div>
                    <strong>Sales Intelligence</strong>
                    <p>Leaderboard penjualan global, PageRank, dan distribusi genre.</p>
                  </div>
                </div>

                <div className="feature-tile">
                  <div className="tile-icon gold"><Sparkles size={18} /></div>
                  <div>
                    <strong>GraphRAG Semantic AI</strong>
                    <p>Cari game lewat makna kalimat berbahasa natural.</p>
                  </div>
                </div>

                <div className="feature-tile">
                  <div className="tile-icon violet"><Network size={18} /></div>
                  <div>
                    <strong>Visual Subgraph Explorer</strong>
                    <p>Inspeksi relasi genre, platform, publisher, dan game serupa.</p>
                  </div>
                </div>
              </div>
            </section>

            <section className="connect-panel">
              <div className="connect-panel-head">
                <div className="connect-icon">
                  <Database size={18} />
                </div>
                <div>
                  <h2>Hubungkan Neo4j</h2>
                  <p>Masukkan kredensial instance lokal Anda untuk memulai</p>
                </div>
              </div>

              <form className="connect-form" onSubmit={handleQuickConnectSubmit}>
                <label className="input-block">
                  <span>Bolt URI</span>
                  <input
                    type="text"
                    value={uri}
                    onChange={(e) => setUri(e.target.value)}
                    placeholder="bolt://localhost:7687"
                    required
                  />
                </label>

                <label className="input-block">
                  <span>Username</span>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="neo4j"
                    required
                  />
                </label>

                <label className="input-block">
                  <span>Password</span>
                  <div className="password-field">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={hasDefaultPassword ? 'Tersimpan di .env' : 'Masukkan password'}
                    />
                    <button
                      type="button"
                      className="eye-btn"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label="Toggle password"
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                </label>

                {connectionError && (
                  <div className="banner banner-error">
                    <AlertCircle size={16} />
                    <span>{connectionError}</span>
                  </div>
                )}

                <button type="submit" className="btn-glow btn-full" disabled={connecting}>
                  {connecting ? (
                    <>
                      <Loader2 size={16} className="spin" />
                      <span>Menghubungkan ke Neo4j...</span>
                    </>
                  ) : (
                    <>
                      <span>Masuk ke Atlas</span>
                      <ArrowRight size={16} />
                    </>
                  )}
                </button>
              </form>
            </section>
          </div>
        ) : (
          <>
            {activeTab === 'overview' && (
              <OverviewTab
                data={overviewData}
                loading={overviewLoading}
                error={overviewError}
                onRefresh={loadOverviewData}
              />
            )}

            {activeTab === 'semantic' && (
              <SemanticSearchTab
                modelName={modelName}
                groqConfigured={groqConfigured}
                groqModel={groqModel}
                nodeSizeBy={nodeSizeBy}
                onNodeSizeChange={setNodeSizeBy}
                onSearch={handleSemanticSearch}
                results={semanticResults}
                loading={semanticLoading}
                error={semanticError}
              />
            )}

            {activeTab === 'explorer' && (
              <GraphExplorerTab
                nodeSizeBy={nodeSizeBy}
                onNodeSizeChange={setNodeSizeBy}
                onSearch={handleGameSearch}
                results={explorerResults}
                hasSearched={explorerSearched}
                loading={explorerLoading}
                error={explorerError}
              />
            )}
          </>
        )}
        </main>
      </div>

      <ConnectionModal
        open={connModalOpen}
        onClose={() => setConnModalOpen(false)}
        uri={uri}
        username={username}
        password={password}
        hasDefaultPassword={hasDefaultPassword}
        onUriChange={setUri}
        onUsernameChange={setUsername}
        onPasswordChange={setPassword}
        onConnect={handleConnect}
        onDisconnect={handleDisconnect}
        connecting={connecting}
        connected={connected}
        connectionError={connectionError}
        indexStatus={indexStatus}
      />
    </div>
  )
}
