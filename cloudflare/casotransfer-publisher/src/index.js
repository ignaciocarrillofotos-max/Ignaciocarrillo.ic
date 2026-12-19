const MAX_FILE_BYTES = 24 * 1024 * 1024;
const MAX_TOTAL_BYTES = 48 * 1024 * 1024;
const MAX_CONTENT_BYTES = 1024 * 1024;
const MEDIA_DIRECTORY = "assets/casotransfer-media";
const CONTENT_PATH = "data/casotransfer-content.json";
const GITHUB_API = "https://api.github.com";
const GITHUB_API_VERSION = "2022-11-28";
const MEDIA_TYPES = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/quicktime": "mov"
};

class GitHubError extends Error {
  constructor(status, message) {
    super(`GitHub respondió ${status}: ${message || "error de publicación"}.`);
    this.status = status === 409 ? 409 : 502;
  }
}

function responseHeaders(origin, env) {
  const headers = {
    "Cache-Control": "no-store",
    "Content-Type": "application/json; charset=utf-8",
    Vary: "Origin"
  };
  if (origin && origin === env.ALLOWED_ORIGIN) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}

function jsonResponse(data, status, origin, env) {
  return new Response(JSON.stringify(data), {
    status,
    headers: responseHeaders(origin, env)
  });
}

function isAuthorized(request, password) {
  const authorization = request.headers.get("Authorization") || "";
  if (!authorization.startsWith("Bearer ")) return false;
  const actual = new TextEncoder().encode(authorization.slice(7));
  const expected = new TextEncoder().encode(password);
  let difference = actual.length ^ expected.length;
  for (let index = 0; index < Math.max(actual.length, expected.length); index += 1) {
    difference |= (actual[index] || 0) ^ (expected[index] || 0);
  }
  return difference === 0;
}

function mediaReferences(content) {
  const fields = [
    ["branding", "logoUrl"],
    ["branding", "markUrl"]
  ];
  const references = new Set();
  for (const [section, key] of fields) {
    const value = content[section]?.[key];
    if (typeof value === "string" && value.startsWith("ct-local:")) {
      references.add(mediaId(value));
    }
  }
  for (const item of content.showcase) {
    if (typeof item.src === "string" && item.src.startsWith("ct-local:")) {
      references.add(mediaId(item.src));
    }
  }
  return references;
}

function mediaId(reference) {
  const id = reference.slice("ct-local:".length);
  if (!/^ct-[a-zA-Z0-9-]{1,100}$/.test(id)) {
    throw new Error("La referencia de un archivo local no es válida.");
  }
  return id;
}

function replaceLocalReferences(content, paths) {
  for (const key of ["logoUrl", "markUrl"]) {
    const value = content.branding[key];
    if (typeof value === "string" && value.startsWith("ct-local:")) {
      content.branding[key] = paths.get(mediaId(value));
    }
  }
  for (const item of content.showcase) {
    if (typeof item.src === "string" && item.src.startsWith("ct-local:")) {
      item.src = paths.get(mediaId(item.src));
    }
  }
}

function encodeBase64(bytes) {
  let binary = "";
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return btoa(binary);
}

async function githubRequest(path, token, method = "GET", body) {
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": GITHUB_API_VERSION,
    "User-Agent": "casotransfer-publisher"
  };
  if (body) headers["Content-Type"] = "application/json";
  const response = await fetch(`${GITHUB_API}${path}`, {
    method,
    headers,
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new GitHubError(response.status, result.message);
  }
  return result;
}

async function publishToGitHub(content, files, env) {
  const repository = `/repos/${encodeURIComponent(env.REPOSITORY_OWNER)}/${encodeURIComponent(env.REPOSITORY_NAME)}`;
  const branch = encodeURIComponent(env.BRANCH || "main");
  const ref = await githubRequest(`${repository}/git/ref/heads/${branch}`, env.GITHUB_TOKEN);
  const headSha = ref.object?.sha;
  if (!headSha) throw new Error("GitHub no devolvió el último commit de la rama.");

  const head = await githubRequest(`${repository}/git/commits/${headSha}`, env.GITHUB_TOKEN);
  const treeEntries = [];
  for (const file of files) {
    const blob = await githubRequest(`${repository}/git/blobs`, env.GITHUB_TOKEN, "POST", {
      content: encodeBase64(file.bytes),
      encoding: "base64"
    });
    treeEntries.push({ path: file.path, mode: "100644", type: "blob", sha: blob.sha });
  }
  const contentBlob = await githubRequest(`${repository}/git/blobs`, env.GITHUB_TOKEN, "POST", {
    content: JSON.stringify(content, null, 2),
    encoding: "utf-8"
  });
  treeEntries.push({ path: CONTENT_PATH, mode: "100644", type: "blob", sha: contentBlob.sha });

  const tree = await githubRequest(`${repository}/git/trees`, env.GITHUB_TOKEN, "POST", {
    base_tree: head.tree.sha,
    tree: treeEntries
  });
  const commit = await githubRequest(`${repository}/git/commits`, env.GITHUB_TOKEN, "POST", {
    message: "Publish CasoTransfer content",
    tree: tree.sha,
    parents: [headSha]
  });
  await githubRequest(`${repository}/git/refs/heads/${branch}`, env.GITHUB_TOKEN, "PATCH", {
    sha: commit.sha,
    force: false
  });
  return commit.sha;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (request.method === "OPTIONS") {
      if (origin !== env.ALLOWED_ORIGIN) return new Response(null, { status: 403 });
      return new Response(null, {
        status: 204,
        headers: {
          ...responseHeaders(origin, env),
          "Access-Control-Allow-Headers": "Authorization, Content-Type",
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Max-Age": "86400"
        }
      });
    }
    if (request.method !== "POST") {
      return jsonResponse({ error: "Método no permitido." }, 405, origin, env);
    }
    if (!env.ALLOWED_ORIGIN || origin !== env.ALLOWED_ORIGIN) {
      return jsonResponse({ error: "Origen no autorizado." }, 403, origin, env);
    }
    if (!env.PUBLISH_PASSWORD || !env.GITHUB_TOKEN) {
      return jsonResponse({ error: "Falta configurar la publicación segura en Cloudflare." }, 503, origin, env);
    }
    if (!isAuthorized(request, env.PUBLISH_PASSWORD)) {
      return jsonResponse({ error: "Contraseña de publicación incorrecta." }, 401, origin, env);
    }
    if (!request.headers.get("Content-Type")?.toLowerCase().startsWith("multipart/form-data")) {
      return jsonResponse({ error: "La petición no contiene el formato de publicación esperado." }, 400, origin, env);
    }
    const length = Number(request.headers.get("Content-Length") || 0);
    if (length > MAX_TOTAL_BYTES + 1024 * 1024) {
      return jsonResponse({ error: "El paquete supera el límite total de 48 MB." }, 413, origin, env);
    }

    try {
      const form = await request.formData();
      const rawContent = form.get("content");
      if (typeof rawContent !== "string") throw new Error("Falta el contenido que se quiere publicar.");
      if (new TextEncoder().encode(rawContent).length > MAX_CONTENT_BYTES) {
        throw new Error("El contenido de CasoTransfer supera el límite permitido.");
      }
      const content = JSON.parse(rawContent);
      if (
        !content || typeof content !== "object" || Array.isArray(content) ||
        !content.branding || typeof content.branding !== "object" || Array.isArray(content.branding) ||
        !Array.isArray(content.showcase)
      ) {
        throw new Error("El contenido de CasoTransfer no tiene un formato válido.");
      }

      const expectedIds = mediaReferences(content);
      const uploads = new Map();
      let totalBytes = 0;
      for (const [field, value] of form.entries()) {
        if (field === "content") continue;
        if (!field.startsWith("media:") || typeof value === "string") {
          throw new Error("La petición incluye un campo de archivo no válido.");
        }
        const id = field.slice("media:".length);
        if (!expectedIds.has(id) || uploads.has(id)) {
          throw new Error("La petición incluye un archivo que no está enlazado al contenido.");
        }
        const extension = MEDIA_TYPES[value.type];
        if (!extension) throw new Error("Hay un archivo con un formato que no se puede publicar.");
        if (value.size > MAX_FILE_BYTES) throw new Error("Un archivo supera el límite de 24 MB.");
        totalBytes += value.size;
        if (totalBytes > MAX_TOTAL_BYTES) throw new Error("El paquete supera el límite total de 48 MB.");
        uploads.set(id, { file: value, extension });
      }
      if (uploads.size !== expectedIds.size) {
        throw new Error("Falta un archivo local enlazado al contenido. Vuelve a seleccionarlo desde el editor.");
      }

      const files = [];
      const publishedPaths = new Map();
      for (const [id, upload] of uploads) {
        const path = `${MEDIA_DIRECTORY}/${id}.${upload.extension}`;
        publishedPaths.set(id, path);
        files.push({ path, bytes: new Uint8Array(await upload.file.arrayBuffer()) });
      }
      replaceLocalReferences(content, publishedPaths);
      let commit;
      try {
        commit = await publishToGitHub(content, files, env);
      } catch (error) {
        return jsonResponse(
          { error: error.message || "No se pudo publicar en GitHub." },
          error.status || 502,
          origin,
          env
        );
      }
      return jsonResponse({ commit }, 200, origin, env);
    } catch (error) {
      return jsonResponse({ error: error.message || "No se pudieron publicar los cambios." }, 400, origin, env);
    }
  }
};
