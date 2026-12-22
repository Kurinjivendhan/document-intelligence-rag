
import pytest

from app.services.text_splitter import split_text_into_chunks


def sample_pages():
    return [
        {
            "filename": "sample.pdf",
            "page_number": 1,
            "text": "This is a sample document sentence. " * 50
        }
    ]


def test_split_text_returns_chunks():
    chunks = split_text_into_chunks(sample_pages())

    assert len(chunks) > 0


def test_chunks_contain_required_metadata():
    chunks = split_text_into_chunks(sample_pages())

    for chunk in chunks:
        assert "filename" in chunk
        assert "page_number" in chunk
        assert "chunk_index" in chunk
        assert "text" in chunk


def test_chunk_size_is_respected():
    chunks = split_text_into_chunks(
        sample_pages(),
        chunk_size=300,
        chunk_overlap=50
    )

    for chunk in chunks:
        assert len(chunk["text"]) <= 300


def test_empty_input():
    chunks = split_text_into_chunks([])

    assert chunks == []


def test_invalid_chunk_size():
    with pytest.raises(ValueError):
        split_text_into_chunks(sample_pages(), chunk_size=0)


def test_invalid_chunk_overlap():
    with pytest.raises(ValueError):
        split_text_into_chunks(
            sample_pages(),
            chunk_size=100,
            chunk_overlap=100
        )
