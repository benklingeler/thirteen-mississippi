export type ApiProblem = "offline" | "tooMany" | "failed";

export class ApiError extends Error {
  readonly problem: ApiProblem;

  constructor(problem: ApiProblem) {
    super(problem);
    this.problem = problem;
  }
}

async function open(path: "/api/tables" | "/api/quick"): Promise<string> {
  let response: Response;
  try {
    response = await fetch(path, { method: "POST" });
  } catch {
    throw new ApiError("offline");
  }
  if (response.status === 429) throw new ApiError("tooMany");
  if (!response.ok) throw new ApiError("failed");
  const { code }: { code: string } = await response.json();
  return code;
}

export const openPrivateTable = () => open("/api/tables");
export const findPublicTable = () => open("/api/quick");
