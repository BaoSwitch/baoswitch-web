export type ApiError = { code?: string; message?: string };

/** Reads an error body from the proxy without ever throwing. */
export async function readError(res: Response): Promise<ApiError> {
  const body = (await res.json().catch(() => null)) as ApiError | null;
  return { code: body?.code, message: body?.message ?? "Something went wrong. Please try again." };
}
