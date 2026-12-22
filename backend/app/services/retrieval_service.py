
import math
import re
from collections import Counter

from app.services.embedding_service import generate_embedding
from app.services.vector_store import collection

STOPWORDS = {
    "a", "an", "the", "is", "are", "was", "were", "be", "been", "being",
    "in", "on", "at", "to", "for", "of", "with", "by", "from", "as", "into",
    "about", "and", "or", "but", "if", "that", "this", "these", "those",
    "what", "which", "who", "whom", "whose", "when", "where", "why", "how",
    "did", "does", "do", "has", "have", "had", "can", "could", "will", "would",
    "his", "her", "their", "its", "my", "your", "our", "it", "he", "she", "they",
    "any", "all", "many", "much", "also", "used", "using", "mentioned", "listed",
}


def _tokenize(text: str) -> list[str]:
    """Lowercase alphanumeric tokenizer that preserves decimals, emails, and numbers."""
    raw_tokens = re.findall(r"[a-zA-Z0-9]+(?:[._@+-][a-zA-Z0-9]+)*", (text or "").lower())
    tokens: list[str] = []
    for tok in raw_tokens:
        if tok in STOPWORDS:
            continue
        tokens.append(tok)
        if "." in tok or "-" in tok:
            for part in re.split(r"[.-]+", tok):
                if part and part not in STOPWORDS and part != tok:
                    tokens.append(part)
    return tokens


def _compute_bm25_scores(
    query: str,
    documents: list[str],
    k1: float = 1.5,
    b: float = 0.75,
) -> list[float]:
    """Lightweight Okapi BM25 scorer over candidate chunk texts."""
    if not documents:
        return []

    query_tokens = _tokenize(query)
    if not query_tokens:
        return [0.0] * len(documents)

    doc_tokens_list = [_tokenize(doc) for doc in documents]
    n_docs = len(doc_tokens_list)
    avg_dl = sum(len(t) for t in doc_tokens_list) / max(1, n_docs)

    doc_freqs: Counter[str] = Counter()
    for tokens in doc_tokens_list:
        for unique_tok in set(tokens):
            doc_freqs[unique_tok] += 1

    scores: list[float] = []
    query_unique = list(dict.fromkeys(query_tokens))

    for tokens in doc_tokens_list:
        tf_map = Counter(tokens)
        dl = len(tokens)
        score = 0.0

        for term in query_unique:
            tf = tf_map.get(term, 0)
            if tf == 0:
                continue
            df = doc_freqs.get(term, 0)
            idf = math.log(1.0 + (n_docs - df + 0.5) / (df + 0.5))
            denom = tf + k1 * (1.0 - b + b * (dl / max(1.0, avg_dl)))
            score += idf * ((tf * (k1 + 1.0)) / denom)

        scores.append(score)

    return scores


def _min_max_normalize(values: list[float]) -> list[float]:
    """Normalize a list of scores into [0, 1] without distorting flat arrays."""
    if not values:
        return []
    lo = min(values)
    hi = max(values)
    span = hi - lo
    if span <= 1e-12:
        return [1.0 if hi > 0 else 0.0 for _ in values]
    return [(v - lo) / span for v in values]


def search_similar_chunks(
    query: str,
    document_id: str | None = None,
    document_ids: list[str] | None = None,
    top_k: int = 3,
    mode: str = "hybrid",
    dense_weight: float = 0.5,
    bm25_weight: float = 0.5,
) -> list[dict]:
    """Retrieve the top-k chunks for the selected documents.

    Args:
        query: Search query text.
        document_id: Optional single document ID.
        document_ids: Optional list of document IDs.
        top_k: Number of chunks to return.
        mode: "dense" (baseline cosine vector search) or "hybrid"
              (min-max normalized dense cosine + BM25 lexical fusion).
        dense_weight: Weight for normalized dense cosine similarity.
        bm25_weight: Weight for normalized BM25 lexical relevance.
    """
    if not query.strip():
        raise ValueError("Search query cannot be empty")

    if mode not in ("dense", "hybrid", "hybrid_v3"):
        raise ValueError(
            "Retrieval mode must be 'dense', 'hybrid', or 'hybrid_v3'"
        )

    selected_ids = document_ids or (
        [document_id] if document_id else []
    )

    if not selected_ids:
        raise ValueError("At least one document ID is required")

    if any(not doc_id.strip() for doc_id in selected_ids):
        raise ValueError("Document IDs cannot be empty")

    if top_k <= 0:
        raise ValueError("top_k must be positive")

    selected_ids = list(dict.fromkeys(selected_ids))

    document_filter = {
        "document_id": {"$in": selected_ids}
    }

    matching_documents = collection.get(
        where=document_filter,
        include=["metadatas"]
    )

    total_records = len(matching_documents["ids"])

    if total_records == 0:
        return []

    query_embedding = generate_embedding(query)
    
    if mode == "hybrid_v3":
        return _search_hybrid_rrf(
            query=query,
            query_embedding=query_embedding,
            document_filter=document_filter,
            top_k=top_k,
            total_records=total_records
        )

  
    candidate_k = (
        min(top_k, total_records)
        if mode == "dense"
        else min(max(top_k * 4, 20), total_records)
    )

    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=candidate_k,
        where=document_filter,
        include=["documents", "metadatas", "distances"]
    )

    candidates = []
    for index in range(len(results["ids"][0])):
        distance = results["distances"][0][index]
        candidates.append({
            "id": results["ids"][0][index],
            "text": results["documents"][0][index],
            "metadata": results["metadatas"][0][index],
            "distance": distance,
            "similarity": 1 - distance,
            "dense_rank": index + 1,
        })

    if mode == "dense":
        return candidates[:top_k]

    bm25_scores = _compute_bm25_scores(
        query,
        [chunk["text"] for chunk in candidates],
    )
    dense_scores = [chunk["similarity"] for chunk in candidates]

    norm_dense = _min_max_normalize(dense_scores)
    norm_bm25 = _min_max_normalize(bm25_scores)

    has_lexical_signal = max(bm25_scores, default=0.0) > 0.0

    for chunk, raw_bm25, nd, nb in zip(candidates, bm25_scores, norm_dense, norm_bm25):
        chunk["bm25_score"] = round(raw_bm25, 4)
        chunk["hybrid_score"] = round(
            (dense_weight * nd + bm25_weight * nb) if has_lexical_signal else nd,
            4,
        )

    fused = sorted(
        candidates,
        key=lambda c: (-c["hybrid_score"], -c["similarity"]),
    )

    return fused[:top_k]




def _search_hybrid_rrf(
    query,
    query_embedding,
    document_filter,
    top_k,
    total_records,
    rrf_k=60
):
    # 1. Retrieve candidates independently using dense search
    dense_count = min(max(top_k * 4, 20), total_records)

    dense_results = collection.query(
        query_embeddings=[query_embedding],
        n_results=dense_count,
        where=document_filter,
        include=["documents", "metadatas", "distances"]
    )

    dense_ids = dense_results["ids"][0]
    dense_texts = dense_results["documents"][0]
    dense_metadatas = dense_results["metadatas"][0]
    dense_distances = dense_results["distances"][0]

    candidates = {}

    for rank, chunk_id in enumerate(dense_ids, start=1):
        candidates[chunk_id] = {
            "id": chunk_id,
            "text": dense_texts[rank - 1],
            "metadata": dense_metadatas[rank - 1],
            "distance": dense_distances[rank - 1],
            "similarity": 1 - dense_distances[rank - 1],
            "dense_rank": rank,
            "bm25_rank": None,
            "bm25_score": 0,
            "rrf_score": 1 / (rrf_k + rank)
        }

    # 2. Retrieve ALL selected document chunks for BM25
    all_chunks = collection.get(
        where=document_filter,
        include=["documents", "metadatas"]
    )

    bm25_scores = _compute_bm25_scores(
        query,
        all_chunks["documents"]
    )

    # 3. Rank chunks using BM25
    bm25_ranked = sorted(
        zip(
            all_chunks["ids"],
            all_chunks["documents"],
            all_chunks["metadatas"],
            bm25_scores
        ),
        key=lambda item: item[3],
        reverse=True
    )

    # 4. Merge BM25 rankings with dense rankings
    for rank, (chunk_id, text, metadata, score) in enumerate(
        bm25_ranked, start=1
    ):
        if score <= 0:
            continue

        if chunk_id not in candidates:
            candidates[chunk_id] = {
                "id": chunk_id,
                "text": text,
                "metadata": metadata,
                "distance": None,
                "similarity": None,
                "dense_rank": None,
                "bm25_rank": rank,
                "bm25_score": score,
                "rrf_score": 0
            }

        candidate = candidates[chunk_id]
        candidate["bm25_rank"] = rank
        candidate["bm25_score"] = score
        candidate["rrf_score"] += 1 / (rrf_k + rank)

    # 5. Return the highest RRF-ranked chunks
    ranked_results = sorted(
        candidates.values(),
        key=lambda item: item["rrf_score"],
        reverse=True
    )

    return ranked_results[:top_k]
