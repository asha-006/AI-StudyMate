
from sentence_transformers import SentenceTransformer


# Load the embedding model
def load_embedding_model():
    model = SentenceTransformer("all-MiniLM-L6-v2")
    return model


# Convert text chunks into embeddings
def generate_embeddings(chunks):
    if not chunks:
        return []

    model = load_embedding_model()

    texts = [chunk["text"] for chunk in chunks]

    embeddings = model.encode(
        texts,
        normalize_embeddings=True
    )

    # Attach embeddings to their respective chunks
    embedded_chunks = []

    for chunk, embedding in zip(chunks, embeddings):
        embedded_chunks.append({
            **chunk,
            "embedding": embedding.tolist()
        })

    return embedded_chunks
