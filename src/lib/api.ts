/** Posts to one of our own routes. Throws an Error whose message can be shown to the person. */
export async function post<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => {
    throw new Error("The app could not be reached. Check your connection and try again.");
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) throw new Error(data?.error ?? "Something went wrong. Try again.");
  return data as T;
}

export const messageOf = (reason: unknown) => (reason instanceof Error ? reason.message : "Something went wrong. Try again.");
