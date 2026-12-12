from typing import Any

from settings import NEO4J_DATABASE, VECTOR_INDEX


def read_query(driver: Any, query: str, **parameters: Any) -> list[dict[str, Any]]:
    with driver.session(database=NEO4J_DATABASE) as session:
        return session.execute_read(
            lambda tx: [record.data() for record in tx.run(query, **parameters)]
        )


def load_overview(
    driver: Any,
) -> tuple[dict[str, Any], list[dict[str, Any]], list[dict[str, Any]]]:
    totals = read_query(
        driver,
        """
        MATCH (g:Game)
        WITH count(g) AS games, sum(coalesce(g.globalSales, 0.0)) AS sales
        CALL {
          MATCH (ge:Genre)
          RETURN count(ge) AS genres
        }
        CALL {
          MATCH (p:Platform)
          RETURN count(p) AS platforms
        }
        RETURN games, sales, genres, platforms
        """,
    )
    top_games = read_query(
        driver,
        """
        MATCH (g:Game)
        RETURN g.name AS name, g.year AS year, g.globalSales AS sales,
               g.pagerank AS pagerank
        ORDER BY g.globalSales DESC
        LIMIT 10
        """,
    )
    genres = read_query(
        driver,
        """
        MATCH (g:Game)-[:HAS_GENRE]->(ge:Genre)
        RETURN ge.name AS genre, count(g) AS games
        ORDER BY games DESC
        LIMIT 10
        """,
    )
    return totals[0] if totals else {}, top_games, genres


def load_semantic_context(
    driver: Any,
    top_k: int,
    query_embedding: list[float],
) -> list[dict[str, Any]]:
    return read_query(
        driver,
        """
        CALL db.index.vector.queryNodes($indexName, $topK, $queryEmbedding)
        YIELD node AS g, score
        MATCH (g)-[:HAS_GENRE]->(ge:Genre),
              (g)-[:ON_PLATFORM]->(pl:Platform),
              (g)-[:PUBLISHED_BY]->(pub:Publisher)
        OPTIONAL MATCH (g)-[:SIMILAR_TO]->(sim:Game)
        WITH g, ge, pl, pub, score, collect(DISTINCT sim.name)[0..3] AS gameSerupaGDS
        WITH g, ge, pl, pub, score, gameSerupaGDS,
             reduce(s = '', x IN gameSerupaGDS |
               s + CASE WHEN s = '' THEN x ELSE ', ' + x END) AS daftarSerupa
        RETURN g.rank AS rank, g.name AS judul, ge.name AS genre,
               pl.name AS platform, pub.name AS publisher, g.year AS tahun,
               g.globalSales AS globalSales, g.communityId AS communityId,
               round(coalesce(g.pagerank, 0.0), 4) AS pageRank,
               round(score, 4) AS vectorScore,
               g.profileText + CASE WHEN daftarSerupa <> ''
                 THEN ' | Game Serupa (GDS): ' + daftarSerupa ELSE '' END AS ragContext
        ORDER BY vectorScore DESC
        """,
        indexName=VECTOR_INDEX,
        topK=top_k,
        queryEmbedding=query_embedding,
    )


def load_semantic_graph(
    driver: Any,
    top_k: int,
    query_embedding: list[float],
) -> list[dict[str, Any]]:
    return read_query(
        driver,
        """
        CALL db.index.vector.queryNodes($indexName, $topK, $queryEmbedding)
        YIELD node AS g, score
        MATCH (g)-[:HAS_GENRE]->(ge:Genre),
              (g)-[:ON_PLATFORM]->(pl:Platform),
              (g)-[:PUBLISHED_BY]->(pub:Publisher)
        OPTIONAL MATCH (g)-[r:SIMILAR_TO]->(sim:Game)
        WITH g, ge, pl, pub, score,
             collect(DISTINCT {game: sim, score: r.score}) AS similar
        RETURN g, ge, pl, pub, score,
               [item IN similar WHERE item.game IS NOT NULL][0..3] AS similar
        ORDER BY score DESC
        """,
        indexName=VECTOR_INDEX,
        topK=top_k,
        queryEmbedding=query_embedding,
    )


def search_games(driver: Any, term: str, limit: int) -> list[dict[str, Any]]:
    return read_query(
        driver,
        """
        MATCH (g:Game)
        WHERE toLower(g.name) CONTAINS toLower($term)
        OPTIONAL MATCH (g)-[:HAS_GENRE]->(ge:Genre)
        OPTIONAL MATCH (g)-[:ON_PLATFORM]->(pl:Platform)
        OPTIONAL MATCH (g)-[:PUBLISHED_BY]->(pub:Publisher)
        OPTIONAL MATCH (g)-[r:SIMILAR_TO]->(sim:Game)
        WITH g, collect(DISTINCT ge)[0..3] AS genres,
             collect(DISTINCT pl)[0..3] AS platforms,
             collect(DISTINCT pub)[0..3] AS publishers,
             [item IN collect(DISTINCT {game: sim, score: r.score})
               WHERE item.game IS NOT NULL][0..3] AS similar
        RETURN g, genres, platforms, publishers, similar
        ORDER BY g.globalSales DESC
        LIMIT $limit
        """,
        term=term,
        limit=limit,
    )


def expand_game_rows(rows: list[dict[str, Any]]) -> list[dict[str, Any]]:
    expanded = []
    for row in rows:
        game = row["g"]
        for field in ("genres", "platforms", "publishers"):
            for entity in row[field]:
                expanded.append(
                    {
                        "g": game,
                        "ge" if field == "genres" else "pl" if field == "platforms" else "pub": entity,
                    }
                )
        for similar in row["similar"]:
            expanded.append(
                {
                    "g": game,
                    "sim": similar["game"],
                    "sim_score": similar["score"],
                }
            )
    return expanded
