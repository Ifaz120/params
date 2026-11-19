
// Where API requests go.
//
// - Development: NEXT_PUBLIC_API_URL in .env.local is the server's own
//   address, for example "http://localhost:5000/api".
// - Production: leave NEXT_PUBLIC_API_URL UNSET. Requests then go to the
//   website's own address under "/api", and next.config.ts forwards them to
//   the real server. The browser only ever talks to one site, so the login
//   cookie is first-party (Safari and iPhone block third-party cookies).
//
// If NEXT_PUBLIC_API_URL is still set in production the app keeps working
// the old way (direct to the server), so switching over cannot break sign-in.
const API_URL = (process.env.NEXT_PUBLIC_API_URL || "/api").replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data: unknown) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.data = data;
  }
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);

  // Let the browser set the correct Content-Type for FormData.
  if (
    options.body &&
    !(options.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      credentials: "include",
      headers,
    });
  } catch (error) {
    // Preserve intentional request cancellation.
    if (error instanceof Error && error.name === "AbortError") {
      throw error;
    }

    throw new Error(
      "Unable to connect to the server. Please check your connection and try again."
    );
  }

  // Handle empty responses, including HTTP 204.
  const responseText = await response.text();

  let data: unknown = null;

  if (responseText) {
    try {
      data = JSON.parse(responseText);
    } catch {
      data = responseText;
    }
  }

  if (!response.ok) {
    const message =
      typeof data === "object" &&
      data !== null &&
      "message" in data &&
      typeof data.message === "string"
        ? data.message
        : typeof data === "string" && data.length > 0
          ? data
          : `Request failed with status ${response.status}`;

    throw new ApiError(message, response.status, data);
  }

  return data as T;
}
