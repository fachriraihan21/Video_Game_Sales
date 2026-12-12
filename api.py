from typing import Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from neo4j.exceptions import Neo4jError
from pydantic import BaseModel, Field

from graph_builder import build_graph_data
from queries import expand_game_rows, load_overview, read_query, search_games
from rag import generate_groq_answer, semantic_search
from settings import (
    GROQ_API_KEY,
    GROQ_MODEL,
    MODEL_NAME,
    NEO4J_DATABASE,
    NEO4J_PASSWORD,
    NEO4J_URI,
    NEO4J_USER,
    VECTOR_INDEX,
    get_driver,
)

app = FastAPI(title="Game Graph Explorer API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.state.connection = None


class ConnectRequest(BaseModel):
    uri: str = NEO4J_URI
    username: str = NEO4J_USER
    password: str = ""
    useEnvPassword: bool = False


class SemanticSearchRequest(BaseModel):
    question: str
    topK: int = Field(default=8, ge=3, le=20)
    nodeSizeBy: str = "globalSales"
    useLlm: bool = True


class GameSearchRequest(BaseModel):
    term: str
    limit: int = Field(default=12, ge=1, le=30)
    nodeSizeBy: str = "globalSales"


def _check_vector_index(driver: Any) -> dict[str, Any]:
    try:
        indexes = read_query(
            driver,
            """
            SHOW VECTOR INDEXES
            YIELD name, state, labelsOrTypes, properties
            WHERE name = $indexName
            RETURN name, state, labelsOrTypes, properties
            """,
            indexName=VECTOR_INDEX,
        )
    except Neo4jError as exc:
        return {
            "name": VECTOR_INDEX,
            "found": False,
            "state": "ERROR",
            "error": f"Gagal memeriksa vector index: {exc}",
        }

    if not indexes:
        return {
            "name": VECTOR_INDEX,
            "found": False,
            "state": "MISSING",
            "error": None,
        }

    index_info = indexes[0]
    return {
        "name": index_info.get("name", VECTOR_INDEX),
        "found": True,
        "state": index_info.get("state", "UNKNOWN"),
        "labelsOrTypes": index_info.get("labelsOrTypes", []),
        "properties": index_info.get("properties", []),
        "error": None,
    }


def _get_active_driver():
    credentials = getattr(app.state, "connection", None)
    if not credentials:
        raise HTTPException(
            status_code=401,
            detail="Neo4j belum terhubung. Masukkan kredensial lalu klik Hubungkan.",
        )
    try:
        driver = get_driver(*credentials)
        driver.verify_connectivity()
        return driver
    except Neo4jError as exc:
        app.state.connection = None
        raise HTTPException(status_code=502, detail=f"Koneksi Neo4j gagal: {exc}") from exc
    except OSError as exc:
        app.state.connection = None
        raise HTTPException(
            status_code=502,
            detail=f"Neo4j tidak bisa dijangkau: {exc}",
        ) from exc


@app.get("/api/config")
def get_config() -> dict[str, Any]:
    credentials = getattr(app.state, "connection", None)
    connected = False
    vector_index = None

    if credentials:
        try:
            driver = get_driver(*credentials)
            driver.verify_connectivity()
            connected = True
            vector_index = _check_vector_index(driver)
        except (Neo4jError, OSError):
            app.state.connection = None

    return {
        "uri": credentials[0] if credentials else NEO4J_URI,
        "username": credentials[1] if credentials else NEO4J_USER,
        "hasDefaultPassword": bool(NEO4J_PASSWORD),
        "database": NEO4J_DATABASE,
        "modelName": MODEL_NAME,
        "vectorIndex": VECTOR_INDEX,
        "groqConfigured": bool(GROQ_API_KEY),
        "groqModel": GROQ_MODEL,
        "connected": connected,
        "indexStatus": vector_index,
    }


@app.post("/api/connect")
def connect_neo4j(payload: ConnectRequest) -> dict[str, Any]:
    uri = payload.uri.strip()
    username = payload.username.strip()
    password = payload.password
    if payload.useEnvPassword and not password:
        password = NEO4J_PASSWORD

    if not uri or not username:
        raise HTTPException(status_code=400, detail="Bolt URI dan Username wajib diisi.")

    try:
        driver = get_driver(uri, username, password)
        driver.verify_connectivity()
    except Neo4jError as exc:
        raise HTTPException(status_code=400, detail=f"Koneksi Neo4j gagal: {exc}") from exc
    except OSError as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Neo4j tidak bisa dijangkau: {exc}",
        ) from exc

    app.state.connection = (uri, username, password)
    return {
        "connected": True,
        "uri": uri,
        "username": username,
        "indexStatus": _check_vector_index(driver),
    }


@app.post("/api/disconnect")
def disconnect_neo4j() -> dict[str, bool]:
    app.state.connection = None
    return {"connected": False}


@app.get("/api/overview")
def get_overview() -> dict[str, Any]:
    driver = _get_active_driver()
    try:
        totals, top_games, genres = load_overview(driver)
        return {
            "totals": totals,
            "topGames": top_games,
            "genres": genres,
        }
    except Neo4jError as exc:
        raise HTTPException(status_code=500, detail=f"Gagal memuat overview: {exc}") from exc


@app.post("/api/semantic-search")
def run_semantic_search(payload: SemanticSearchRequest) -> dict[str, Any]:
    question = payload.question.strip()
    if not question:
        raise HTTPException(status_code=400, detail="Masukkan pertanyaan terlebih dahulu.")

    driver = _get_active_driver()
    try:
        context, graph_rows = semantic_search(driver, question, payload.topK)
        graph = build_graph_data(graph_rows, node_size_by=payload.nodeSizeBy)
        llm_result = (
            generate_groq_answer(question, context)
            if payload.useLlm
            else None
        )
        return {
            "context": context,
            "graph": graph,
            "llm": llm_result,
        }
    except Neo4jError as exc:
        raise HTTPException(status_code=500, detail=f"Query GraphRAG gagal: {exc}") from exc
    except (ImportError, OSError, RuntimeError) as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Gagal memuat model embedding: {exc}",
        ) from exc


@app.post("/api/games/search")
def run_game_search(payload: GameSearchRequest) -> dict[str, Any]:
    term = payload.term.strip()
    if not term:
        raise HTTPException(status_code=400, detail="Masukkan nama game untuk dicari.")

    driver = _get_active_driver()
    try:
        matches = search_games(driver, term, payload.limit)
        expanded_rows = expand_game_rows(matches)
        graph = build_graph_data(expanded_rows, node_size_by=payload.nodeSizeBy)
        games = [
            {
                "name": row["g"].get("name"),
                "year": row["g"].get("year"),
                "globalSales": row["g"].get("globalSales"),
                "pagerank": row["g"].get("pagerank"),
                "communityId": row["g"].get("communityId"),
            }
            for row in matches
            if row.get("g")
        ]
        return {
            "games": games,
            "graph": graph,
        }
    except Neo4jError as exc:
        raise HTTPException(status_code=500, detail=f"Gagal mencari game: {exc}") from exc
