
from sentence_transformers import SentenceTransformer
from backend.app.vector_store import search_similar_chunks


# Load embedding model
model = SentenceTransformer("all-MiniLM-L6-v2")


# Convert student question into embedding
def create_query_embedding(question):

    embedding = model.encode(
        question,
        normalize_embeddings=True
    )

    return embedding.tolist()


# Retrieve relevant PDF chunks for a specific user
def retrieve_relevant_chunks(question, user_id, top_k=3):

    query_embedding = create_query_embedding(question)

    results = search_similar_chunks(
        query_embedding=query_embedding,
        user_id=user_id,
        top_k=top_k
    )

    retrieved_chunks = []

    if results and results.get("documents") and results["documents"][0]:

        for text, metadata, distance in zip(
            results["documents"][0],
            results["metadatas"][0],
            results["distances"][0]
        ):

            retrieved_chunks.append({
                "text": text,
                "filename": metadata["filename"],
                "page_number": metadata["page_number"],
                "distance": distance
            })

    return retrieved_chunks
