from backend.schemas.validation import CRITERIA

DEFAULT_WEIGHTS = {c: 1.0 for c in CRITERIA}

def weighted_score(criteria: dict, weights: dict) -> float:
    """Deterministic weighted mean of 1-5 scores. No LLM involved."""
    total = sum(weights[c] for c in CRITERIA)
    return round(sum(criteria[c]["score"] * weights[c] for c in CRITERIA) / total, 2)

def rank(assessments: dict, weights: dict) -> list[dict]:
    rows = []
    for a in assessments.values():
        backed = sum(1 for c in CRITERIA if a["criteria"][c]["evidence_backed"])
        rows.append({"idea_id": a["idea_id"], "title": a["title"], "weighted_score": weighted_score(a["criteria"], weights),
                     "evidence_backed_criteria": backed, "total_criteria": len(CRITERIA)})
    return sorted(rows, key=lambda r: r["weighted_score"], reverse=True)
