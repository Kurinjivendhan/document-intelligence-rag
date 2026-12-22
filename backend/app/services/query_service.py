
from google import genai

from app.core.config import settings


client = genai.Client(
    api_key=settings.GEMINI_API_KEY
)

QUERY_MODEL = "gemini-3.8-flash"


def rewrite_question(
    question: str,
    conversation_history: list[dict]
) -> str:

    if not conversation_history:
        return question

    history_text = "\n".join(
        f"{message['role']}: {message['content']}"
        for message in conversation_history
    )

    prompt = f"""
    You are a query rewriting assistant for a conversational
    document question-answering system.

    Your job is to convert the latest user question into a
    complete, standalone search query.

    Use the conversation history to resolve references.

    IMPORTANT RULES:
    1. Resolve pronouns such as it, they, them, this, and those.
    2. Include all relevant entities mentioned in the conversation.
    3. Never produce an incomplete question.
    4. Preserve the original meaning.
    5. Do not answer the question.
    6. Do not introduce facts that are not in the conversation.
    7. Return exactly one complete search query.
    8. Do not include explanations or additional text.

    EXAMPLE:

    Conversation:
    User: What programming languages are mentioned in my resume?
    Assistant: Python, JavaScript and SQL.

    Latest question:
    Which of them are used in the backend?

    Correct rewritten query:
    Which of Python, JavaScript, and SQL are used in backend development?

    CONVERSATION HISTORY:
    {history_text}

    LATEST USER QUESTION:
    {question}

    STANDALONE SEARCH QUERY:
    """

    response = client.models.generate_content(
        model=QUERY_MODEL,
        contents=prompt,
        config={
            "temperature": 0.1,
            "max_output_tokens": 150
        }
    )

    rewritten_query = (response.text or "").strip()

    if not rewritten_query:
        return question

    return rewritten_query
