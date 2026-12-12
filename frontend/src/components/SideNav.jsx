import { BarChart3, Gamepad2, Network, Sparkles, X } from 'lucide-react'

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', desc: 'Ringkasan & leaderboard', icon: BarChart3 },
  { id: 'semantic', label: 'Semantic AI', desc: 'Pencarian GraphRAG', icon: Sparkles },
  { id: 'explorer', label: 'Graph Explorer', desc: 'Eksplorasi relasi graf', icon: Network },
]

export default function SideNav({
  activeTab,
  onTabChange,
  mobileOpen,
  onCloseMobile,
}) {
  return (
    <aside className={`left-rail ${mobileOpen ? 'open' : ''}`} aria-label="Menu fitur">
      <div className="rail-brand">
        <div className="brand-badge">
          <Gamepad2 size={18} />
        </div>
        <div className="brand-text">
          <strong>Game Graph Atlas</strong>
          <span>Neo4j · GraphRAG · GDS</span>
        </div>
        <button
          type="button"
          className="rail-close-btn"
          onClick={onCloseMobile}
          aria-label="Tutup menu"
        >
          <X size={17} />
        </button>
      </div>

      <div className="rail-section-label">Fitur Eksplorasi</div>

      <nav className="rail-nav">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          const isActive = activeTab === item.id
          return (
            <button
              key={item.id}
              type="button"
              className={`rail-nav-item ${isActive ? 'active' : ''}`}
              onClick={() => {
                onTabChange(item.id)
                onCloseMobile()
              }}
            >
              <span className="rail-nav-icon">
                <Icon size={17} />
              </span>
              <span className="rail-nav-copy">
                <strong>{item.label}</strong>
                <small>{item.desc}</small>
              </span>
            </button>
          )
        })}
      </nav>
    </aside>
  )
}
