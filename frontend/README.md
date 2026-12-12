# Game Graph Atlas — Frontend (React JS)

Antarmuka web React JS + Vite untuk **Game Graph Atlas**, terhubung ke backend
FastAPI di `../api.py`.

## Teknologi

- **React 19** + **Vite**
- **vis-network** (`vis-network/standalone`) untuk visualisasi graf interaktif
- **lucide-react** untuk ikon antarmuka
- **oxlint** untuk linting

## Struktur Folder `src/`

| File | Keterangan |
| --- | --- |
| `src/App.jsx` | Root aplikasi, state koneksi Neo4j, dan alur halaman. |
| `src/api.js` | Helper HTTP `fetch` ke endpoint `/api/*`. |
| `src/components/SideNav.jsx` | Navigasi fitur di sisi kiri (`Overview`, `Semantic AI`, `Graph Explorer`). |
| `src/components/TopBar.jsx` | Header halaman, status vector index, dan tombol koneksi Neo4j. |
| `src/components/ConnectionModal.jsx` | Modal konfigurasi dan pemutusan koneksi Neo4j. |
| `src/components/OverviewTab.jsx` | Dashboard KPI, Top 10 leaderboard, dan grafik distribusi genre. |
| `src/components/SemanticSearchTab.jsx` | Pencarian semantik GraphRAG (tampilan kartu/tabel + konteks LLM). |
| `src/components/GraphExplorerTab.jsx` | Pencarian game berdasarkan judul dan eksplorasi subgraph. |
| `src/components/GraphView.jsx` | Kanvas `vis-network` dengan kontrol `Pause/Play`, `Fit`, metrik ukuran node, dan panel inspektor node. |

## Proxy Pengembangan

Di `vite.config.js`, seluruh request ke `/api` diteruskan ke backend FastAPI:

```js
proxy: {
  '/api': {
    target: 'http://127.0.0.1:8000',
    changeOrigin: true,
  },
}
```

Pastikan backend FastAPI sudah berjalan di port `8000` sebelum memakai UI.

## Perintah

```powershell
cd D:\Video_Game_Sales\frontend
npm install
npm run dev      
npm run lint    
npm run build    
npm run preview  
```
