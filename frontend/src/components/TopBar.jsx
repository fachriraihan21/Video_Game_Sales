import { Database, Gamepad2, Menu, Settings2 } from 'lucide-react'

const TAB_TITLES = {
  overview: 'Overview Analitik',
  semantic: 'Semantic AI · GraphRAG',
  explorer: 'Graph Explorer',
}

export default function TopBar({
  connected,
  activeTab,
  indexStatus,
  uri,
  onOpenConnection,
  onOpenMobileNav,
}) {
  const indexOnline = indexStatus?.found && indexStatus?.state === 'ONLINE'

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <div className="topbar-left">
          {connected ? (
            <>
              <button
                type="button"
                className="mobile-nav-trigger"
                onClick={onOpenMobileNav}
                aria-label="Buka menu fitur"
              >
                <Menu size={18} />
              </button>
              <div className="page-heading">
                <span className="page-kicker">GAME GRAPH ATLAS</span>
                <strong className="page-title">{TAB_TITLES[activeTab] || 'Dashboard'}</strong>
              </div>
            </>
          ) : (
            <div className="brand-lockup">
              <div className="brand-badge">
                <Gamepad2 size={18} />
              </div>
              <div className="brand-text">
                <strong>Game Graph Atlas</strong>
                <span>Neo4j · GraphRAG · GDS</span>
              </div>
            </div>
          )}
        </div>

        <div className="topbar-actions">
          {connected && indexStatus && (
            <div
              className={`index-pill ${indexOnline ? 'online' : 'warn'}`}
              title={`Vector index: ${indexStatus.name}`}
            >
              <span className="dot" />
              <span>{indexOnline ? 'Vector Index Online' : `${indexStatus.name}: ${indexStatus.state}`}</span>
            </div>
          )}

          <button
            type="button"
            className={`conn-pill ${connected ? 'connected' : ''}`}
            onClick={onOpenConnection}
          >
            <span className={`status-dot ${connected ? 'on' : 'off'}`} />
            <Database size={14} />
            <span className="conn-label">
              {connected ? uri.replace(/^bolt:\/\//, '').replace(/^neo4j:\/\//, '') : 'Hubungkan Neo4j'}
            </span>
            <Settings2 size={13} className="conn-gear" />
          </button>
        </div>
      </div>
    </header>
  )
}
