
from backend.app.vector_store import (
    store_embeddings,
    search_similar_chunks
)


# Sample data for two different users
user_a_chunks = [
    {
        "text": "User A studies Artificial Intelligence.",
        "filename": "user_a.pdf",
        "page_number": 1,
        "embedding": [1.0] + [0.0] * 383
    }
]

user_b_chunks = [
    {
        "text": "User B studies Data Science.",
        "filename": "user_b.pdf",
        "page_number": 1,
        "embedding": [0.0, 1.0] + [0.0] * 382
    }
]


# Store data separately
store_embeddings(user_a_chunks, user_id="test_user_A")
store_embeddings(user_b_chunks, user_id="test_user_B")


# Search independently
result_a = search_similar_chunks(
    [1.0] + [0.0] * 383,
    user_id="test_user_A"
)

result_b = search_similar_chunks(
    [0.0, 1.0] + [0.0] * 382,
    user_id="test_user_B"
)


# Verify isolation
assert all(
    metadata["user_id"] == "test_user_A"
    for metadata in result_a["metadatas"][0]
)

assert all(
    metadata["user_id"] == "test_user_B"
    for metadata in result_b["metadatas"][0]
)

print("User A results:", result_a["documents"][0])
print("User B results:", result_b["documents"][0])
print("SUCCESS: User isolation verified!")
