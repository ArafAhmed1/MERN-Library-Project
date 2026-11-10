const REQUEST_TIMEOUT_MS = 8000;

const fetchWithTimeout = async (url, options = {}) => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        "User-Agent": "LibraryWebApp/1.0",
        ...(options.headers || {}),
      },
    });
  } finally {
    clearTimeout(timeout);
  }
};

const isHttpUrl = (value) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

const hasPdfSignature = (bytes) => (
  bytes.length >= 5 &&
  bytes[0] === 0x25 &&
  bytes[1] === 0x50 &&
  bytes[2] === 0x44 &&
  bytes[3] === 0x46 &&
  bytes[4] === 0x2d
);

const hasImageSignature = (bytes) => (
  (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) ||
  (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47)
);

const isUsableResource = async (url, type) => {
  if (!isHttpUrl(url)) return false;
  if (url.includes("link.to.")) return false;

  try {
    const response = await fetchWithTimeout(url, {
      method: "GET",
      headers: type === "pdf" ? { Range: "bytes=0-4" } : {},
    });
    if (!response.ok) return false;

    const reader = response.body?.getReader();
    const firstChunk = reader ? await reader.read() : { value: new Uint8Array() };
    await reader?.cancel();
    const bytes = firstChunk.value || new Uint8Array();
    const contentType = response.headers.get("content-type") || "";
    if (type === "pdf") return contentType.includes("pdf") || hasPdfSignature(bytes);
    return contentType.startsWith("image/") || hasImageSignature(bytes);
  } catch {
    return false;
  }
};

const getOpenLibraryBook = async (book) => {
  const query = new URLSearchParams({
    title: book.title,
    author: book.author,
    limit: "1",
  });
  const response = await fetchWithTimeout(`https://openlibrary.org/search.json?${query}`);
  if (!response.ok) return null;

  const data = await response.json();
  return data.docs?.[0] || null;
};

const getArchivePdf = async (identifiers = []) => {
  const publicIdentifiers = identifiers.filter((identifier) => (
    !identifier.startsWith("bwb_") && !identifier.includes("0000")
  ));

  for (const identifier of publicIdentifiers.slice(0, 5)) {
    try {
      const response = await fetchWithTimeout(
        `https://archive.org/metadata/${encodeURIComponent(identifier)}`,
      );
      if (!response.ok) continue;

      const metadata = await response.json();
      const pdfFile = metadata.files?.find((file) => (
        file.name?.toLowerCase().endsWith(".pdf") &&
        !file.name.toLowerCase().includes("_text.pdf")
      ));
      if (!pdfFile) continue;

      const pdfUrl = `https://archive.org/download/${encodeURIComponent(identifier)}/${pdfFile.name
        .split("/")
        .map(encodeURIComponent)
        .join("/")}`;
      if (await isUsableResource(pdfUrl, "pdf")) return pdfUrl;
    } catch {
      // Try the next public archive record.
    }
  }

  return null;
};

export const resolveBookResources = async (book, { includePdf = true } = {}) => {
  const resources = {
    pdfUrl: includePdf && await isUsableResource(book.pdfLink, "pdf") ? book.pdfLink : null,
    coverUrl: await isUsableResource(book.coverImageLink, "cover") ? book.coverImageLink : null,
  };

  if ((!includePdf || resources.pdfUrl) && resources.coverUrl) return resources;

  try {
    const openLibraryBook = await getOpenLibraryBook(book);
    if (!resources.coverUrl && openLibraryBook?.cover_i) {
      const coverUrl = `https://covers.openlibrary.org/b/id/${openLibraryBook.cover_i}-L.jpg`;
      if (await isUsableResource(coverUrl, "cover")) resources.coverUrl = coverUrl;
    }
    if (includePdf && !resources.pdfUrl && openLibraryBook?.ebook_access === "public") {
      resources.pdfUrl = await getArchivePdf(openLibraryBook.ia);
    }
  } catch (error) {
    console.error("Book resource lookup failed:", error.message);
  }

  return resources;
};

export const createFallbackCover = (title, author) => {
  const safeTitle = String(title || "Book").replace(/[<>&'"]/g, "");
  const safeAuthor = String(author || "").replace(/[<>&'"]/g, "");
  const initials = safeTitle
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 900">
    <defs><linearGradient id="bg" x1="0" x2="1" y1="0" y2="1">
      <stop offset="0" stop-color="#173b5f"/><stop offset="1" stop-color="#8d4b52"/>
    </linearGradient></defs>
    <rect width="600" height="900" fill="url(#bg)"/>
    <text x="300" y="350" fill="#fff" font-size="150" font-family="Georgia" text-anchor="middle">${initials}</text>
    <text x="300" y="590" fill="#fff" font-size="34" font-family="Georgia" text-anchor="middle">${safeTitle}</text>
    <text x="300" y="650" fill="#dbe8f2" font-size="22" font-family="Arial" text-anchor="middle">${safeAuthor}</text>
  </svg>`;
};

export const fetchResource = fetchWithTimeout;
