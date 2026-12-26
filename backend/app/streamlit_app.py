
import streamlit as st
import pymupdf

from chunking import split_text_into_chunks
from embeddings import generate_embeddings
from vector_store import store_embeddings


st.set_page_config(
    page_title="AI StudyMate",
    page_icon="📚",
    layout="wide"
)

st.title("📚 AI StudyMate")
st.subheader("Your AI-Powered Learning Companion")

st.write("Upload your study PDF to process and index its content.")

st.divider()

uploaded_file = st.file_uploader(
    "Upload your study PDF",
    type=["pdf"],
    help="Maximum file size: 10 MB"
)

MAX_FILE_SIZE = 10 * 1024 * 1024

if uploaded_file is not None:

    st.subheader("📄 Uploaded Document")

    st.write("**File Name:**", uploaded_file.name)
    st.write("**File Size:**", f"{uploaded_file.size / 1024:.2f} KB")

    if uploaded_file.size == 0:
        st.error("The uploaded PDF is empty.")

    elif uploaded_file.size > MAX_FILE_SIZE:
        st.error("File size exceeds the 10 MB limit.")

    else:
        st.success("PDF validation successful!")

        if st.button("Process PDF", type="primary"):

            pdf_document = None

            try:
                pdf_bytes = uploaded_file.getvalue()

                pdf_document = pymupdf.open(
                    stream=pdf_bytes,
                    filetype="pdf"
                )

                if len(pdf_document) == 0:
                    st.error("The PDF contains no pages.")

                else:
                    extracted_pages = []

                    for page_number, page in enumerate(
                        pdf_document, start=1
                    ):
                        extracted_pages.append({
                            "page_number": page_number,
                            "text": page.get_text()
                        })

                    st.success("PDF text extraction completed!")

                    st.metric("Total Pages", len(extracted_pages))

                    chunks = split_text_into_chunks(
                        pages=extracted_pages,
                        filename=uploaded_file.name,
                        chunk_size=500,
                        overlap=50
                    )

                    st.subheader("🧩 Text Chunking")
                    st.metric("Total Text Chunks", len(chunks))

                    if not chunks:
                        st.warning(
                            "No readable text found in this PDF."
                        )

                    else:
                        with st.spinner("Generating embeddings..."):

                            embedded_chunks = generate_embeddings(chunks)

                        st.success("Embeddings generated successfully!")

                        with st.spinner("Storing vectors in ChromaDB..."):

                            stored_count = store_embeddings(
                              embedded_chunks,
                              user_id="streamlit_demo"
                            )
                        
                    

                        st.success(
                            "PDF successfully processed and indexed!"
                        )

                        col1, col2, col3 = st.columns(3)

                        col1.metric(
                            "Total Pages",
                            len(extracted_pages)
                        )

                        col2.metric(
                            "Total Chunks",
                            len(chunks)
                        )

                        col3.metric(
                            "Stored Vectors",
                            stored_count
                        )

                        st.subheader("📖 Extracted Content")

                        for page in extracted_pages:
                            with st.expander(
                                f"Page {page['page_number']}"
                            ):
                                st.text(page["text"])

                        st.subheader("🗂️ Stored Document Chunks")

                        for index, chunk in enumerate(
                            embedded_chunks, start=1
                        ):
                            with st.expander(f"Chunk {index}"):

                                st.write(
                                    "**Filename:**",
                                    chunk["filename"]
                                )

                                st.write(
                                    "**Page Number:**",
                                    chunk["page_number"]
                                )

                                st.write("**Text:**", chunk["text"])

                                st.write(
                                    "**Vector Dimensions:**",
                                    len(chunk["embedding"])
                                )

            except Exception as error:
                st.error(f"PDF Processing Error: {error}")

            finally:
                if pdf_document is not None:
                    pdf_document.close()


st.divider()

st.caption(
    "AI StudyMate | PDF Processing and Vector Indexing"
)

from qa import answer_question

st.divider()

st.header("💬 Ask Questions from Your PDF")

question = st.text_input(
    "Enter your question",
    placeholder="Example: What is Artificial Intelligence?"
)

if st.button("Get Answer", type="primary"):

    if not question.strip():
        st.warning("Please enter a question.")

    else:
        with st.spinner("Finding answers from your PDF..."):

            try:
                result = answer_question(
                  question,
                  user_id="streamlit_demo"
                )

                st.subheader("🤖 AI StudyMate Answer")
                st.write(result["answer"])

                st.subheader("📚 Source References")

                for source in result["sources"]:
                    st.write(
                        f"📄 {source['filename']} "
                        f"| Page: {source['page_number']}"
                    )

            except Exception as error:
                st.error(f"Question Answering Error: {error}")
