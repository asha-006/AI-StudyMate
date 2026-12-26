
import pytest
import pymupdf

from fastapi import HTTPException, UploadFile
from io import BytesIO

from backend.app.main import (
    extract_pdf_text,
    read_pdf
)


def create_test_pdf():
    pdf = pymupdf.open()

    page = pdf.new_page()
    page.insert_text(
        (50, 50),
        "Artificial Intelligence and Machine Learning"
    )

    content = pdf.tobytes()
    pdf.close()

    return content


def test_extract_pdf_text():
    content = create_test_pdf()

    text, pages = extract_pdf_text(content)

    assert "Artificial Intelligence" in text
    assert pages == 1


def test_extract_multiple_pages():
    pdf = pymupdf.open()

    page1 = pdf.new_page()
    page1.insert_text(
        (50, 50),
        "Artificial Intelligence"
    )

    page2 = pdf.new_page()
    page2.insert_text(
        (50, 50),
        "Machine Learning"
    )

    content = pdf.tobytes()
    pdf.close()

    text, pages = extract_pdf_text(content)

    assert pages == 2
    assert "Artificial Intelligence" in text
    assert "Machine Learning" in text


@pytest.mark.anyio
async def test_read_valid_pdf():
    content = create_test_pdf()

    file = UploadFile(
        filename="test.pdf",
        file=BytesIO(content)
    )

    result = await read_pdf(file)

    assert len(result) > 0


@pytest.mark.anyio
async def test_reject_invalid_file():
    file = UploadFile(
        filename="test.txt",
        file=BytesIO(b"test content")
    )

    with pytest.raises(HTTPException) as error:
        await read_pdf(file)

    assert error.value.status_code == 400


@pytest.mark.anyio
async def test_reject_empty_pdf():
    file = UploadFile(
        filename="empty.pdf",
        file=BytesIO(b"")
    )

    with pytest.raises(HTTPException) as error:
        await read_pdf(file)

    assert error.value.status_code == 400
