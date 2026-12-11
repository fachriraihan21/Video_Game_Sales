# Game Graph Explorer

Aplikasi web berbasis React JS dan FastAPI untuk menjelajahi data game di
database graf Neo4j. Gunakan pencarian biasa, pencarian semantik, dan
visualisasi graf untuk menemukan hubungan antar-game.

## Fitur

- Navigasi fitur di sisi kiri layar (**Overview**, **Semantic AI**, dan **Graph
  Explorer**) setelah terhubung ke Neo4j.
- Ringkasan analitik: jumlah game, genre, platform, total penjualan global,
  leaderboard top 10 game, dan distribusi genre.
- Pencarian semantik menggunakan `intfloat/multilingual-e5-small`, cosine
  similarity, embedding ternormalisasi, dan prefix `query: `.
- Konteks GraphRAG berdasarkan relasi genre, platform, publisher, dan game
  serupa dari GDS dengan tampilan kartu maupun tabel.
- Visualisasi subgraph interaktif dengan `vis-network` (kontrol `Pause/Play`,
  `Fit`, relasi `SIMILAR_TO`, dan panel inspektor detail node saat diklik).
- Pencarian game berdasarkan nama.
- Warna node berdasarkan `communityId`; ukuran node dapat diganti langsung antara
  `Global Sales`, `PageRank`, atau `Degree`.
- Status koneksi Neo4j dan vector index melalui header serta modal koneksi.

## Persyaratan

- Windows dengan Python 3.10 atau lebih baru dan Node.js 18 atau lebih baru.
- Neo4j yang sudah berisi graph game.
- Vector index `game_embedding_index` yang tersedia dan berstatus `ONLINE`.
- Koneksi internet saat model embedding pertama kali diunduh.

> Aplikasi ini tidak mengimpor CSV, membuat atau mengubah graph, maupun
> menghasilkan embedding untuk data game. Database dan index harus disiapkan
> terlebih dahulu.

## Struktur proyek

| File / Folder | Keterangan |
| --- | --- |
| `api.py` | Server FastAPI dan endpoint REST untuk frontend React. |
| `settings.py` | Pengaturan model, index, dan koneksi Neo4j. |
| `embedding_model.py` | Pemuatan dan cache model embedding. |
| `rag.py` | Pembuatan embedding pertanyaan dan pencarian semantik. |
| `queries.py` | Query Cypher untuk overview, pencarian, konteks, dan subgraph. |
| `graph_builder.py` | Pembentuk data node dan edge graf untuk frontend. |
| `frontend/` | Aplikasi web React JS (Vite + `vis-network`). |
| `requirements.txt` | Daftar dependensi Python. |

## Instalasi

### 1. Backend Python

Buka PowerShell di folder proyek, lalu buat virtual environment dan pasang
dependensi:

```powershell
cd D:\Video_Game_Sales
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
```

### 2. Frontend React JS

```powershell
cd D:\Video_Game_Sales\frontend
npm install
```

## Konfigurasi Neo4j

Buat file `.env` di folder proyek, lalu isi dengan konfigurasi database Anda:

```dotenv
NEO4J_URI=bolt://localhost:7687
NEO4J_USER=neo4j
NEO4J_PASSWORD=ganti_dengan_password_anda
NEO4J_DATABASE=neo4j
```

Nilai tersebut juga dapat dimasukkan langsung melalui halaman awal atau tombol
koneksi Neo4j di pojok kanan atas aplikasi.

> Jangan bagikan atau commit file `.env` karena berisi kredensial database.

## Menjalankan aplikasi

Jalankan backend FastAPI di satu terminal:

```powershell
cd D:\Video_Game_Sales
.\.venv\Scripts\uvicorn.exe api:app --reload --port 8000
```

Jalankan frontend React (Vite) di terminal kedua:

```powershell
cd D:\Video_Game_Sales\frontend
npm run dev
```

Buka alamat yang ditampilkan Vite, biasanya
[http://localhost:5173](http://localhost:5173).
