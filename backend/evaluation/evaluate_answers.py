
import json
import time
from pathlib import Path

from google import genai
from google.genai import errors

from app.core.config import settings
from app.services.retrieval_service import search_similar_chunks
from app.services.generation_service import generate_answer


BASE_DIR = Path(__file__).resolve().parent

DATASET_FILE = BASE_DIR / "answer_dataset.json"
OUTPUT_FILE = BASE_DIR / "answer_evaluation_results.json"

JUDGE_MODEL = "gemini-3.5-flash-lite"

client = genai.Client(api_key=settings.GEMINI_API_KEY)


def evaluate_answer(question, reference_answer, generated_answer, context):

    prompt = f"""
You are an evaluator for a Retrieval-Augmented Generation system.

QUESTION:
{question}

REFERENCE ANSWER:
{reference_answer}

RETRIEVED CONTEXT:
{context}

GENERATED ANSWER:
{generated_answer}

Score each metric from 1 to 5:

1. correctness: Does the answer match the reference?
2. faithfulness: Are claims supported by retrieved context?
3. relevance: Does it directly answer the question?

Return ONLY valid JSON:

{{
  "correctness": 1,
  "faithfulness": 1,
  "relevance": 1,
  "reason": "Brief explanation"
}}
"""

    response = client.models.generate_content(
        model=JUDGE_MODEL,
        contents=prompt,
        config={
            "temperature": 0,
            "response_mime_type": "application/json"
        }
    )

    return json.loads(response.text)


def generate_with_retry(question, chunks, max_retries=3):

    for attempt in range(max_retries):
        try:
            return generate_answer(
                question=question,
                retrieved_chunks=chunks
            )

        except errors.ServerError as error:
            if attempt == max_retries - 1:
                raise

            print(f"Gemini unavailable: {error}")
            delay = 2 ** (attempt + 1)
            print(f"Retrying in {delay} seconds...")
            time.sleep(delay)


def save_results(results):

    metrics = ["correctness", "faithfulness", "relevance"]

    completed = [
        item for item in results if "scores" in item
    ]

    averages = {}

    for metric in metrics:
        averages[metric] = round(
            sum(item["scores"][metric] for item in completed)
            / len(completed), 2
        ) if completed else 0

    output = {
        "total_questions": len(results),
        "completed_questions": len(completed),
        "average_scores": averages,
        "results": results
    }

    with open(OUTPUT_FILE, "w", encoding="utf-8") as file:
        json.dump(output, file, indent=4, ensure_ascii=False)


def main():

    with open(DATASET_FILE, "r", encoding="utf-8") as file:
        dataset = json.load(file)

    results = []

    for index, item in enumerate(dataset, start=1):

        question = item["question"]
        document_ids = item["document_ids"]
        reference_answer = item["reference_answer"]

        print(f"\nEvaluating question {index}/{len(dataset)}")
        print(f"Question: {question}")

        try:
            chunks = search_similar_chunks(
                query=question,
                document_ids=document_ids,
                top_k=3,
                mode="hybrid"
            )

            context = "\n\n".join(
                chunk["text"] for chunk in chunks
            )

            generated_answer = generate_with_retry(
                question=question,
                chunks=chunks
            )

            print("Generated answer:", generated_answer)

            scores = evaluate_answer(
                question,
                reference_answer,
                generated_answer,
                context
            )

            print("Scores:", scores)

            result = {
                "question": question,
                "generated_answer": generated_answer,
                "reference_answer": reference_answer,
                "retrieved_chunk_ids": [
                    chunk["id"] for chunk in chunks
                ],
                "scores": scores
            }

        except errors.ServerError as error:

            print(f"Gemini unavailable for question {index}: {error}")

            result = {
                "question": question,
                "reference_answer": reference_answer,
                "evaluation_error": str(error)
            }

        results.append(result)
        save_results(results)

    print("\n========== EVALUATION SUMMARY ==========")

    with open(OUTPUT_FILE, "r", encoding="utf-8") as file:
        final_results = json.load(file)

    print("Completed:", final_results["completed_questions"])
    print("Average scores:", final_results["average_scores"])
    print("Saved to:", OUTPUT_FILE)


if __name__ == "__main__":
    main()
