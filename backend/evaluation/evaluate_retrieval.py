
import json
from pathlib import Path

from app.services.retrieval_service import search_similar_chunks


BASE_DIR = Path(__file__).resolve().parent
DATASET_FILE = BASE_DIR / "dataset.json"
OUTPUT_FILE = BASE_DIR / "evaluation_results.json"

K_VALUES = [1, 2, 3]
RETRIEVAL_MODES = ["dense", "hybrid", "hybrid_v3"]


def calculate_metrics(retrieved_ids, relevant_ids, k):
    """Calculate Precision@K, Recall@K and Reciprocal Rank@K."""

    retrieved_at_k = retrieved_ids[:k]
    relevant_set = set(relevant_ids)

    relevant_retrieved = sum(
        1 for chunk_id in retrieved_at_k
        if chunk_id in relevant_set
    )

    precision = relevant_retrieved / k if k else 0.0

    recall = (
        relevant_retrieved / len(relevant_set)
        if relevant_set else 0.0
    )

    reciprocal_rank = 0.0

    for rank, chunk_id in enumerate(retrieved_at_k, start=1):
        if chunk_id in relevant_set:
            reciprocal_rank = 1 / rank
            break

    return {
        "precision": precision,
        "recall": recall,
        "mrr": reciprocal_rank
    }


def evaluate_mode(dataset, mode):
    """Evaluate one retrieval mode against the complete dataset."""

    question_results = []

    for index, item in enumerate(dataset, start=1):
        question = item["question"]
        document_ids = item["document_ids"]
        relevant_ids = item["relevant_chunk_ids"]

        retrieved_chunks = search_similar_chunks(
            query=question,
            document_ids=document_ids,
            top_k=max(K_VALUES),
            mode=mode
        )

        retrieved_ids = [
            chunk["id"] for chunk in retrieved_chunks
        ]

        metrics = {}

        for k in K_VALUES:
            metrics[f"precision@{k}"], metrics[f"recall@{k}"], metrics[f"mrr@{k}"] = (
                calculate_metrics(retrieved_ids, relevant_ids, k).values()
            )

        question_results.append({
            "question_number": index,
            "question": question,
            "retrieved_chunk_ids": retrieved_ids,
            "relevant_chunk_ids": relevant_ids,
            "metrics": metrics
        })

        print(f"[{mode.upper()}] Question {index}/{len(dataset)} completed")

    return question_results


def calculate_averages(question_results):
    """Calculate mean metrics across all evaluation questions."""

    if not question_results:
        return {}

    metric_names = question_results[0]["metrics"].keys()

    return {
        metric: round(
            sum(result["metrics"][metric] for result in question_results)
            / len(question_results),
            4
        )
        for metric in metric_names
    }


def main():
    with open(DATASET_FILE, "r", encoding="utf-8") as file:
        dataset = json.load(file)

    if not dataset:
        raise ValueError("Evaluation dataset is empty.")

    results = {}

    for mode in RETRIEVAL_MODES:
        print(f"\nStarting {mode.upper()} evaluation...")

        question_results = evaluate_mode(dataset, mode)

        results[mode] = {
            "averages": calculate_averages(question_results),
            "questions": question_results
        }

    output = {
        "total_questions": len(dataset),
        "k_values": K_VALUES,
        "results": results
    }

    with open(OUTPUT_FILE, "w", encoding="utf-8") as file:
        json.dump(output, file, indent=2, ensure_ascii=False)

    print("\n========== EVALUATION SUMMARY ==========")

    for mode, result in results.items():
        print(f"\n{mode.upper()} RETRIEVAL")

        for metric, value in result["averages"].items():
            print(f"{metric}: {value}")

    print(f"\nDetailed results saved to: {OUTPUT_FILE}")


if __name__ == "__main__":
    main()
