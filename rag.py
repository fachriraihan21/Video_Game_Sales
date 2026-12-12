from typing import Any

import requests

from embedding_model import get_embedding_model
from queries import load_semantic_context, load_semantic_graph
from settings import GROQ_API_KEY, GROQ_MODEL

GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions"


def semantic_search(
    driver: Any,
    question: str,
    top_k: int,
) -> tuple[list[dict[str, Any]], list[dict[str, Any]]]:
    model = get_embedding_model()
    query_embedding = model.encode(
        "query: " + question,
        normalize_embeddings=True,
    ).tolist()
    context = load_semantic_context(driver, top_k, query_embedding)
    graph_rows = load_semantic_graph(driver, top_k, query_embedding)
    return context, graph_rows


def _format_context_block(context: list[dict[str, Any]]) -> str:
    lines: list[str] = []
    for idx, item in enumerate(context, start=1):
        lines.append(
            f"[{idx}] {item.get('judul', 'Unknown')} | "
            f"Genre: {item.get('genre', '-')} | "
            f"Platform: {item.get('platform', '-')} | "
            f"Publisher: {item.get('publisher', '-')} | "
            f"Tahun: {item.get('tahun', '-')} | "
            f"Global Sales: {item.get('globalSales', '-')}M | "
            f"CommunityId: {item.get('communityId', '-')} | "
            f"PageRank: {item.get('pageRank', '-')} | "
            f"VectorScore: {item.get('vectorScore', '-')}\n"
            f"Detail: {item.get('ragContext') or '-'}"
        )
    return "\n\n".join(lines)


def generate_groq_answer(
    question: str,
    context: list[dict[str, Any]],
    model_name: str | None = None,
) -> dict[str, Any]:
    chosen_model = (model_name or GROQ_MODEL).strip() or GROQ_MODEL
    if not GROQ_API_KEY:
        return {
            "answer": None,
            "model": chosen_model,
            "usage": None,
            "error": "GROQ_API_KEY belum diatur di file .env.",
        }

    if not context:
        return {
            "answer": "Tidak ditemukan data game yang relevan di Neo4j untuk menjawab pertanyaan ini.",
            "model": chosen_model,
            "usage": None,
            "error": None,
        }

    system_prompt = (
        "Anda adalah asisten analitik Video Game GraphRAG berbasis Neo4j. "
        "Jawab pertanyaan pengguna dalam bahasa Indonesia yang jelas, ringkas, dan terstruktur. "
        "Gunakan HANYA fakta, angka penjualan (dalam juta/M), tahun, genre, platform, publisher, "
        "skor PageRank, communityId, dan relasi game serupa yang tersedia pada konteks berikut. "
        "Jika ada informasi yang tidak terdapat di konteks, nyatakan bahwa informasi tersebut tidak tersedia di hasil pencarian."
    )
    user_prompt = (
        f"Pertanyaan pengguna:\n{question}\n\n"
        f"Konteks GraphRAG dari Neo4j:\n{_format_context_block(context)}"
    )

    try:
        response = requests.post(
            GROQ_API_URL,
            headers={
                "Authorization": f"Bearer {GROQ_API_KEY}",
                "Content-Type": "application/json",
            },
            json={
                "model": chosen_model,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt},
                ],
                "temperature": 0.2,
                "max_tokens": 900,
            },
            timeout=30,
        )
    except requests.RequestException as exc:
        return {
            "answer": None,
            "model": chosen_model,
            "usage": None,
            "error": f"Gagal menghubungi Groq API: {exc}",
        }

    if not response.ok:
        try:
            err_payload = response.json()
            err_msg = err_payload.get("error", {}).get("message") or response.text
        except ValueError:
            err_msg = response.text
        return {
            "answer": None,
            "model": chosen_model,
            "usage": None,
            "error": f"Groq API error ({response.status_code}): {err_msg}",
        }

    payload = response.json()
    choices = payload.get("choices") or []
    answer_text = (
        choices[0].get("message", {}).get("content", "").strip()
        if choices
        else ""
    )
    return {
        "answer": answer_text or None,
        "model": payload.get("model", chosen_model),
        "usage": payload.get("usage"),
        "error": None if answer_text else "Groq API mengembalikan respons kosong.",
    }
