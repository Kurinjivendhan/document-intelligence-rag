
from app.services.conversation_service import (
    initialize_database,
    create_conversation,
    save_message,
    get_conversation_history
)



initialize_database()



document_id = "aa28bb64dee4463495868fb2b68c89ff"

conversation_id = create_conversation(document_id)

print("CONVERSATION CREATED:")
print(conversation_id)



save_message(
    conversation_id,
    "user",
    "What programming languages are mentioned in my resume?"
)

save_message(
    conversation_id,
    "assistant",
    "Python, JavaScript and SQL."
)

save_message(
    conversation_id,
    "user",
    "Which of them are used in the backend?"
)



history = get_conversation_history(conversation_id)

print("\nCONVERSATION HISTORY:")

for message in history:
    print(f"{message['role']}: {message['content']}")
