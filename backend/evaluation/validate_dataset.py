
import json
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent

with open(BASE_DIR / "chunks.json", encoding="utf-8") as file:
    chunks = json.load(file)

with open(BASE_DIR / "dataset.json", encoding="utf-8") as file:
    dataset = json.load(file)

available_ids = {chunk["chunk_id"] for chunk in chunks}

errors = 0

for index, item in enumerate(dataset, start=1):
    invalid_ids = set(item["relevant_chunk_ids"]) - available_ids

    if invalid_ids:
        print(f"Question {index}: Invalid chunk IDs: {invalid_ids}")
        errors += 1
    elif not item["relevant_chunk_ids"]:
        print(f"Question {index}: No relevance labels")
        errors += 1

if errors:
    print(f"\nValidation failed: {errors} issue(s)")
else:
    print(f"\nValidation passed: {len(dataset)} questions, all chunk IDs valid.")
