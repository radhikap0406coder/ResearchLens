from fastapi import APIRouter, UploadFile, File, HTTPException
import fitz

router = APIRouter()
MAX_FILE_SIZE = 10 * 1024 * 1024


@router.post("/extract")
async def extract(file: UploadFile = File(...)):
    if file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Only PDF files are allowed.")

    try:
        pdf_bytes = await file.read()
        if len(pdf_bytes) > MAX_FILE_SIZE:
            raise HTTPException(status_code=400, detail="PDF file is too large.")

        pdf = fitz.open(stream=pdf_bytes, filetype="pdf")
        page_texts = []
        for page_number, page in enumerate(pdf, start=1):
            page_text = page.get_text().strip()
            if page_text:
                page_texts.append(f"[Page {page_number}]\n{page_text}")
        page_count = len(pdf)
        pdf.close()

        text = "\n\n".join(page_texts)
        if not text.strip():
            raise HTTPException(
                status_code=400,
                detail="No readable text found in the PDF. Scanned PDFs need OCR.",
            )

        return {
            "filename": file.filename,
            "pages": page_count,
            "page_count": page_count,
            "characters": len(text),
            "text": text,
        }
    except HTTPException:
        raise
    except Exception as exc:
        print(f"[extract] PDF extraction error: {exc}")
        raise HTTPException(
            status_code=500,
            detail="Failed to extract text from PDF.",
        )
