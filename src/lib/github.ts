import "server-only";

const README_TIMEOUT_MS = 5_000;
const README_MAX_BYTES = 64 * 1024;
// raw.githubusercontent.com membedakan huruf besar/kecil pada nama berkas.
const README_FILENAMES = ["README.md", "readme.md", "Readme.md"];

const OWNER_PATTERN = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/;
const REPO_PATTERN = /^[A-Za-z0-9._-]{1,100}$/;

export interface GithubRepo {
  owner: string;
  repo: string;
}

export type ReadmeResult =
  | { ok: true; content: string }
  | { ok: false; reason: "README_NOT_FOUND" | "README_FETCH_FAILED" };

/** Mengembalikan owner/repo bila URL menunjuk repository github.com, selain itu null. */
export function parseGithubRepo(repositoryUrl: string): GithubRepo | null {
  let url: URL;
  try {
    url = new URL(repositoryUrl);
  } catch {
    return null;
  }
  if (!["github.com", "www.github.com"].includes(url.hostname)) return null;

  const [owner, rawRepo] = url.pathname.split("/").filter(Boolean);
  const repo = rawRepo?.replace(/\.git$/, "");
  if (!owner || !repo || repo === "." || repo === "..") return null;
  if (!OWNER_PATTERN.test(owner) || !REPO_PATTERN.test(repo)) return null;
  return { owner, repo };
}

async function readLimited(response: Response): Promise<string> {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  let remaining = README_MAX_BYTES;

  while (remaining > 0) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    const chunk = value.subarray(0, remaining);
    remaining -= chunk.byteLength;
    text += decoder.decode(chunk, { stream: true });
  }
  await reader.cancel();
  return text;
}

/**
 * Mengambil README publik. URL selalu dibentuk server dari owner/repo yang
 * sudah divalidasi, bukan dari input kandidat secara langsung.
 */
export async function fetchPublicReadme({
  owner,
  repo,
}: GithubRepo): Promise<ReadmeResult> {
  const signal = AbortSignal.timeout(README_TIMEOUT_MS);
  try {
    for (const filename of README_FILENAMES) {
      const response = await fetch(
        `https://raw.githubusercontent.com/${owner}/${repo}/HEAD/${filename}`,
        { signal, cache: "no-store" }
      );
      if (response.status === 404) continue;
      if (!response.ok) return { ok: false, reason: "README_FETCH_FAILED" };

      const content = (await readLimited(response)).trim();
      return content
        ? { ok: true, content }
        : { ok: false, reason: "README_NOT_FOUND" };
    }
    return { ok: false, reason: "README_NOT_FOUND" };
  } catch {
    return { ok: false, reason: "README_FETCH_FAILED" };
  }
}
