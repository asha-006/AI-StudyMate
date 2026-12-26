
import chromadb
from pathlib import Path
from uuid import uuid4


# Persistent ChromaDB storage
DB_PATH = Path(__file__).resolve().parents[1] / "chroma_db"

client = chromadb.PersistentClient(path=str(DB_PATH))


# New user-isolated collection
# Existing collection is preserved
collection = client.get_or_create_collection(
    name="ai_studymate_documents_v2",
    metadata={"hnsw:space": "cosine"}
)


# Store embeddings for a specific user
def store_embeddings(embedded_chunks, user_id, upload_id=None):

    if not embedded_chunks:
        return 0

    user_id = str(user_id)

    ids = []
    documents = []
    embeddings = []
    metadatas = []

    # Unique ID for each PDF upload
    if upload_id is None:
      upload_id = uuid4().hex

    for index, chunk in enumerate(embedded_chunks):

        ids.append(
            f"{user_id}_{upload_id}_{index}"
        )

        documents.append(chunk["text"])
        embeddings.append(chunk["embedding"])

        metadatas.append({
            "user_id": user_id,
            "upload_id": upload_id,
            "filename": chunk["filename"],
            "page_number": chunk["page_number"]
        })

    collection.upsert(
        ids=ids,
        documents=documents,
        embeddings=embeddings,
        metadatas=metadatas
    )

    return len(ids)


# Search only the specified user's documents
def search_similar_chunks(query_embedding, user_id, top_k=3):

    user_id = str(user_id)

    # Get only this user's records
    user_records = collection.get(
        where={"user_id": user_id},
        include=[]
    )

    user_count = len(user_records["ids"])

    if user_count == 0:
        return []

    # User-specific similarity search
    results = collection.query(
        query_embeddings=[query_embedding],
        n_results=min(top_k, user_count),
        where={"user_id": user_id}
    )

    return results

# Delete embeddings for a specific user's document
def delete_document_embeddings(user_id, upload_id):

    collection.delete(
        where={
            "$and": [
                {"user_id": str(user_id)},
                {"upload_id": upload_id}
            ]
        }
    )
