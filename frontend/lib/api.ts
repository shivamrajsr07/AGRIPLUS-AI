const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export async function fetchApi<T>(path: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, { cache: "no-store" });
  if (!response.ok) throw new Error(`API request failed: ${path}`);
  return response.json();
}

export async function uploadDiseaseImage(file: File) {
  const form = new FormData();
  form.append("file", file);
  const response = await fetch(`${API_URL}/predict-disease`, {
    method: "POST",
    body: form,
  });
  if (!response.ok) throw new Error("Disease prediction failed");
  return response.json();
}
