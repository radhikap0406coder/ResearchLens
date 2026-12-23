import type {
  UploadResponse,
  SummaryResponse,
  ScoreResponse,
  ChatMessage,
  ChatResponse,
} from "@/types";

const BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

async function readError(res: Response, fallback: string): Promise<Error> {
  try {
    const body = await res.json();
    return new Error(body.details || body.error || body.detail || fallback);
  } catch {
    return new Error(fallback);
  }
}

export async function uploadPaper(file: File): Promise<UploadResponse> {
  const formData = new FormData();
  formData.append("file", file, file.name);

  const res = await fetch(`${BASE_URL}/api/upload`, {
    method: "POST",
    body: formData,
  });

  if (!res.ok) throw await readError(res, "Upload failed");
  return res.json();
}

export async function getSummary(paperId: string): Promise<SummaryResponse> {
  const res = await fetch(`${BASE_URL}/api/summary/${paperId}`);
  if (!res.ok) throw await readError(res, "Failed to fetch summary");
  return res.json();
}

export async function getScore(paperId: string): Promise<ScoreResponse> {
  const res = await fetch(`${BASE_URL}/api/score/${paperId}`);
  if (!res.ok) throw await readError(res, "Failed to fetch score");
  return res.json();
}

export async function chatWithPaper(
  paperId: string,
  question: string,
  history: ChatMessage[],
): Promise<ChatResponse> {
  const res = await fetch(`${BASE_URL}/api/papers/${paperId}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, history }),
  });

  if (!res.ok) throw await readError(res, "Chat request failed");
  return res.json();
}
