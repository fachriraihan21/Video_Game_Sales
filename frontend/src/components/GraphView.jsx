import { useEffect, useMemo, useRef, useState } from 'react'
import { Maximize2, Pause, Play, X } from 'lucide-react'
import { DataSet, Network } from 'vis-network/standalone'

const METRIC_OPTIONS = [
  { value: 'globalSales', label: 'Global Sales' },
  { value: 'pagerank', label: 'PageRank' },
  { value: 'degree', label: 'Degree' },
]

function formatPropValue(value) {
  if (value === null || value === undefined || value === '') return '-'
  if (typeof value === 'number') {
    return Number.isInteger(value) ? value.toLocaleString('id-ID') : value.toFixed(4)
  }
  return String(value)
}

export default function GraphView({
  graph,
  nodeSizeBy = 'globalSales',
  onNodeSizeChange,
  height = 600,
}) {
  const containerRef = useRef(null)
  const networkRef = useRef(null)
  const [selectedState, setSelectedState] = useState(null)
  const [physicsEnabled, setPhysicsEnabled] = useState(true)

  const computedNodes = useMemo(() => {
    const rawNodes = graph?.nodes || []
    if (!rawNodes.length) return []

    const gameValues = rawNodes
      .filter((node) => node.group === 'Game')
      .map((node) => {
        const raw = Number(node.properties?.[nodeSizeBy] ?? 0)
        return Number.isFinite(raw) ? Math.max(0, raw) : 0
      })
    const maxMetric = gameValues.length ? Math.max(...gameValues) : 0

    return rawNodes.map((node) => {
      let size = 14
      if (node.group === 'Game') {
        const raw = Number(node.properties?.[nodeSizeBy] ?? 0)
        const val = Number.isFinite(raw) ? Math.max(0, raw) : 0
        size = maxMetric <= 0 ? 18 : 13 + 28 * Math.min(val / maxMetric, 1)
      }
      return {
        id: node.id,
        label: node.label,
        title: node.title,
        group: node.group,
        color: {
          background: node.color,
          border: 'rgba(255,255,255,0.28)',
          highlight: { background: '#f5b942', border: '#ffffff' },
          hover: { background: node.color, border: '#ffffff' },
        },
        accentColor: node.color,
        shape: node.shape,
        size,
        properties: node.properties || {},
      }
    })
  }, [graph, nodeSizeBy])

  const edges = useMemo(() => graph?.edges || [], [graph])
  const selectedNode = selectedState?.graphRef === graph ? selectedState.node : null

  useEffect(() => {
    if (!containerRef.current || !computedNodes.length) {
      if (networkRef.current) {
        networkRef.current.destroy()
        networkRef.current = null
      }
      return undefined
    }

    const nodeMap = new Map(computedNodes.map((node) => [node.id, node]))
    const nodesData = new DataSet(
      computedNodes.map(({ properties: _props, accentColor: _accent, ...visNode }) => visNode),
    )
    const edgesData = new DataSet(
      edges.map((edge) => ({
        ...edge,
        font: { size: 10, color: '#94a3b8', strokeWidth: 3, strokeColor: '#090c14' },
      })),
    )

    const options = {
      nodes: {
        font: { size: 13, face: 'Plus Jakarta Sans, sans-serif', color: '#f1f5f9' },
        borderWidth: 1.5,
        shadow: { enabled: true, color: 'rgba(0,0,0,0.45)', size: 10, x: 0, y: 4 },
      },
      edges: {
        color: { color: 'rgba(148, 163, 184, 0.35)', highlight: '#2dd4bf', hover: '#f5b942' },
        smooth: { type: 'dynamic' },
        arrows: { to: { enabled: true, scaleFactor: 0.45 } },
        width: 1.3,
      },
      interaction: {
        hover: true,
        tooltipDelay: 120,
      },
      physics: {
        enabled: true,
        barnesHut: {
          gravitationalConstant: -3600,
          springLength: 135,
        },
        stabilization: {
          iterations: 130,
        },
      },
    }

    const network = new Network(containerRef.current, { nodes: nodesData, edges: edgesData }, options)
    networkRef.current = network

    network.on('selectNode', (params) => {
      const nodeId = params.nodes?.[0]
      if (!nodeId) return
      const picked = nodeMap.get(nodeId)
      if (!picked) return
      const connectedEdges = edges
        .filter((edge) => edge.from === nodeId || edge.to === nodeId)
        .map((edge) => {
          const otherId = edge.from === nodeId ? edge.to : edge.from
          const otherNode = nodeMap.get(otherId)
          return {
            id: edge.id,
            relation: edge.label,
            direction: edge.from === nodeId ? '→' : '←',
            otherLabel: otherNode?.label || otherId,
            score: edge.score,
          }
        })
      setSelectedState({ graphRef: graph, node: { ...picked, connections: connectedEdges } })
    })

    network.on('deselectNode', () => {
      setSelectedState(null)
    })

    return () => {
      network.destroy()
      networkRef.current = null
    }
  }, [computedNodes, edges, graph])

  const handleTogglePhysics = () => {
    const next = !physicsEnabled
    setPhysicsEnabled(next)
    networkRef.current?.setOptions({ physics: { enabled: next } })
  }

  if (!computedNodes.length) {
    return (
      <div className="banner banner-info">
        <span>Tidak ada data untuk divisualisasikan.</span>
      </div>
    )
  }

  return (
    <div className="canvas-shell" style={{ height: `${height}px` }}>
      {/* Top-left floating stats & metric switcher */}
      <div className="canvas-overlay top-left">
        <span className="canvas-stat-pill mono">
          {computedNodes.length} node · {edges.length} relasi
        </span>
        {onNodeSizeChange && (
          <div className="metric-switch" role="group" aria-label="Metrik ukuran node">
            {METRIC_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                className={nodeSizeBy === opt.value ? 'active' : ''}
                onClick={() => onNodeSizeChange(opt.value)}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Top-right floating canvas controls */}
      <div className="canvas-overlay top-right">
        <button
          type="button"
          className="canvas-ctrl-btn"
          onClick={handleTogglePhysics}
          title={physicsEnabled ? 'Jeda simulasi fisika' : 'Aktifkan simulasi fisika'}
        >
          {physicsEnabled ? <Pause size={14} /> : <Play size={14} />}
          <span>{physicsEnabled ? 'Pause' : 'Play'}</span>
        </button>
        <button
          type="button"
          className="canvas-ctrl-btn"
          onClick={() => networkRef.current?.fit({ animation: true })}
          title="Sesuaikan tampilan graf"
        >
          <Maximize2 size={14} />
          <span>Fit</span>
        </button>
      </div>

      {/* Bottom-left floating legend */}
      <div className="canvas-overlay bottom-left">
        <div className="floating-legend">
          <span>● Game</span>
          <span>◆ Genre · Platform · Publisher</span>
          <span className="rel-tag">HAS_GENRE</span>
          <span className="rel-tag">ON_PLATFORM</span>
          <span className="rel-tag">PUBLISHED_BY</span>
          <span className="rel-tag">SIMILAR_TO</span>
        </div>
      </div>

      <div ref={containerRef} className="graph-canvas" />

      {/* Right floating inspector drawer when node selected */}
      {selectedNode && (
        <aside className="floating-inspector">
          <div className="inspector-head">
            <div>
              <span className="node-type-pill" style={{ borderColor: selectedNode.accentColor }}>
                {selectedNode.group}
              </span>
              <h4>{selectedNode.label}</h4>
            </div>
            <button
              type="button"
              className="icon-close-btn"
              onClick={() => setSelectedState(null)}
              aria-label="Tutup detail node"
            >
              <X size={16} />
            </button>
          </div>

          <div className="inspector-props">
            {Object.entries(selectedNode.properties || {})
              .filter(([key]) => key !== 'profileText')
              .map(([key, value]) => (
                <div key={key} className="prop-tile">
                  <span>{key}</span>
                  <strong className="mono">{formatPropValue(value)}</strong>
                </div>
              ))}
          </div>

          {selectedNode.properties?.profileText && (
            <div className="inspector-bio">
              <span>Ringkasan Profil</span>
              <p>{selectedNode.properties.profileText}</p>
            </div>
          )}

          {selectedNode.connections?.length > 0 && (
            <div className="inspector-edges">
              <span>Relasi Terhubung ({selectedNode.connections.length})</span>
              <div className="edge-chips">
                {selectedNode.connections.map((conn) => (
                  <div key={conn.id} className="edge-chip">
                    <span className="edge-rel mono">{conn.relation}</span>
                    <span>
                      {conn.direction} {conn.otherLabel}
                    </span>
                    {conn.score !== undefined && (
                      <em className="mono">{conn.score.toFixed(3)}</em>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </aside>
      )}
    </div>
  )
}
