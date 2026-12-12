from typing import Any

TYPE_COLORS = {
    "Game": "#d2b16d",
    "Genre": "#78908a",
    "Platform": "#8f83a3",
    "Publisher": "#a77d61",
}

COMMUNITY_COLORS = (
    "#d2b16d",
    "#6f8798",
    "#78958a",
    "#a87563",
    "#88749a",
    "#ae8b53",
    "#5f8787",
    "#9a6e78",
    "#97926b",
    "#6d8067",
)

ALLOWED_METRICS = {"globalSales", "pagerank", "degree"}


def _json_safe(value: Any) -> Any:
    if value is None or isinstance(value, (str, int, float, bool)):
        return value
    if isinstance(value, list):
        return [_json_safe(item) for item in value]
    if isinstance(value, dict):
        return {str(k): _json_safe(v) for k, v in value.items()}
    return str(value)


def _node_key(value: Any, group: str, properties: dict[str, Any]) -> str:
    element_id = getattr(value, "element_id", None)
    if element_id is not None:
        identity = element_id
    elif group == "Game":
        identity = properties.get("rank")
        if identity is None:
            identity = properties.get("name")
    else:
        identity = properties.get("name")

    if identity is None:
        raise ValueError(f"Cannot identify {group} node: missing rank/name property")
    prefix = "game" if group == "Game" else group
    return f"{prefix}:{identity}"


def build_graph_data(
    rows: list[dict[str, Any]],
    node_size_by: str = "globalSales",
) -> dict[str, Any]:
    """Convert Neo4j query rows into vis-network-ready nodes and edges."""
    metric = node_size_by if node_size_by in ALLOWED_METRICS else "globalSales"
    nodes: list[dict[str, Any]] = []
    edges: list[dict[str, Any]] = []
    node_ids: set[str] = set()
    edge_ids: set[tuple[str, str, str]] = set()

    all_game_properties: list[dict[str, Any]] = []
    for row in rows:
        if row.get("g"):
            all_game_properties.append(dict(row["g"]))
        if row.get("sim"):
            all_game_properties.append(dict(row["sim"]))
        for similar in row.get("similar", []):
            if similar.get("game"):
                all_game_properties.append(dict(similar["game"]))

    metric_values: list[float] = []
    for props in all_game_properties:
        try:
            metric_values.append(float(props.get(metric) or 0))
        except (TypeError, ValueError):
            metric_values.append(0.0)
    max_metric = max(metric_values, default=0.0)

    def add_node(
        key: str,
        label: str,
        group: str,
        title: str,
        properties: dict[str, Any] | None = None,
        vector_score: float | None = None,
    ) -> None:
        if key in node_ids:
            return
        props = dict(properties or {})
        community_id = props.get("communityId")
        if community_id is not None:
            try:
                color_index = int(community_id)
            except (TypeError, ValueError):
                color_index = sum(ord(char) for char in str(community_id))
            color = COMMUNITY_COLORS[color_index % len(COMMUNITY_COLORS)]
        else:
            color = TYPE_COLORS.get(group, "#8392a8")

        size = 15.0
        if group == "Game":
            try:
                value = max(0.0, float(props.get(metric) or 0))
            except (TypeError, ValueError):
                value = 0.0
            size = 18.0 if max_metric <= 0 else 12.0 + 30.0 * min(value / max_metric, 1.0)

        # Omit large embedding vectors from the UI payload to keep responses fast.
        clean_props = {
            k: _json_safe(v)
            for k, v in props.items()
            if k != "embedding"
        }
        if vector_score is not None:
            clean_props["vectorScore"] = round(float(vector_score), 4)

        nodes.append(
            {
                "id": key,
                "label": label,
                "title": title,
                "group": group,
                "color": color,
                "shape": "dot" if group == "Game" else "diamond",
                "size": round(size, 2),
                "properties": clean_props,
            }
        )
        node_ids.add(key)

    def add_edge(
        source: str,
        target: str,
        relation: str,
        title: str | None = None,
        score: float | None = None,
    ) -> None:
        edge_key = (source, target, relation)
        if edge_key in edge_ids:
            return
        edge_data: dict[str, Any] = {
            "id": f"{source}__{relation}__{target}",
            "from": source,
            "to": target,
            "label": relation,
            "title": title or relation,
        }
        if score is not None:
            edge_data["score"] = round(float(score), 4)
        edges.append(edge_data)
        edge_ids.add(edge_key)

    for row in rows:
        game = row.get("g")
        if not game:
            continue
        game_props = dict(game)
        game_id = _node_key(game, "Game", game_props)
        game_name = str(game_props.get("name", "Game"))
        score = row.get("score")
        game_title = game_name
        if score is not None:
            game_title += f" | vector score: {score:.4f}"
        add_node(game_id, game_name, "Game", game_title, game_props, vector_score=score)

        for field, relation, group in (
            ("ge", "HAS_GENRE", "Genre"),
            ("pl", "ON_PLATFORM", "Platform"),
            ("pub", "PUBLISHED_BY", "Publisher"),
        ):
            entity = row.get(field)
            if not entity:
                continue
            properties = dict(entity)
            entity_name = str(properties.get("name", group))
            entity_id = _node_key(entity, group, properties)
            add_node(
                entity_id,
                entity_name,
                group,
                f"{group}: {entity_name}",
                properties,
            )
            add_edge(game_id, entity_id, relation)

        similar_games = []
        if row.get("sim"):
            similar_games.append({"game": row["sim"], "score": row.get("sim_score")})
        similar_games.extend(row.get("similar", []))
        for similar in similar_games:
            similar_game = similar.get("game")
            if not similar_game:
                continue
            similar_props = dict(similar_game)
            similar_name = str(similar_props.get("name", "Game"))
            similar_id = _node_key(similar_game, "Game", similar_props)
            add_node(
                similar_id,
                similar_name,
                "Game",
                similar_name,
                similar_props,
            )
            similarity_score = similar.get("score")
            edge_title = "SIMILAR_TO"
            if similarity_score is not None:
                edge_title += f" | score: {similarity_score:.4f}"
            add_edge(game_id, similar_id, "SIMILAR_TO", edge_title, score=similarity_score)

    return {
        "nodes": nodes,
        "edges": edges,
        "nodeSizeBy": metric,
    }
