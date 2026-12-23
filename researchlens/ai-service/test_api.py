import asyncio
from services.summary_chain import generate_summary

async def main():
    try:
        res = await generate_summary("This is a very long text to test the summarization functionality. It needs to be at least fifty characters long so that it does not trigger the HTTP 400 error in the AI service code. We will see if the Gemini API key works. This is a very long text to test the summarization functionality.")
        print("Success:", res)
    except Exception as e:
        print("Error:", e)

if __name__ == "__main__":
    asyncio.run(main())
