from functools import lru_cache
import os

from dotenv import load_dotenv
from neo4j import GraphDatabase


load_dotenv()

MODEL_NAME = "intfloat/multilingual-e5-small"
VECTOR_INDEX = "game_embedding_index"
NEO4J_URI = os.getenv("NEO4J_URI", "bolt://localhost:7687")
NEO4J_USER = os.getenv("NEO4J_USER", os.getenv("NEO4J_USERNAME", "neo4j"))
NEO4J_PASSWORD = os.getenv("NEO4J_PASSWORD", "")
NEO4J_DATABASE = os.getenv("NEO4J_DATABASE", "neo4j")
GROQ_API_KEY = os.getenv("GROQ_API_KEY", "").strip()
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile").strip() or "llama-3.3-70b-versatile"


@lru_cache(maxsize=4)
def get_driver(uri: str, username: str, password: str):
    return GraphDatabase.driver(uri, auth=(username, password))
