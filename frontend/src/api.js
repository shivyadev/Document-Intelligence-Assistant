// All backend calls live here, so components never build URLs themselves.

let tokenGetter = async () => null;

export function setTokenGetter(fn) {
  tokenGetter = fn;
}

async function authHeaders() {
  const token = await tokenGetter(); // Clerk returns a fresh short-lived token each time
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}), ...(await authHeaders()) };
  const res = await fetch(path, { ...options, headers });

  console.log(headers);

  if (!res.ok) {
    // FastAPI sends errors as {"detail": "..."}
    let message = res.statusText;
    try {
      const data = await res.json();
      if (data.detail) {
        message =
          typeof data.detail === "string"
            ? data.detail
            : JSON.stringify(data.detail);
      }
    } catch {
      // response had no JSON body, keep the status text
    }
    throw new Error(message);
  }

  return res.json();
}

export function listChats() {
  return request("/chats");
}

export function createChat(title) {
  return request("/chats", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title }),
  });
}

export function deleteChat(chatId) {
  return request(`/chats/${chatId}`, { method: "DELETE" });
}

export function listDocuments(chatId) {
  return request(`/chats/${chatId}/documents`);
}

export function uploadDocument(chatId, file) {
  // FormData sets its own Content-Type (with the multipart boundary),
  // so we must NOT set that header ourselves. The field name "file" must
  // match the parameter name in the FastAPI route.
  const form = new FormData();
  form.append("file", file);
  return request(`/chats/${chatId}/documents`, { method: "POST", body: form });
}

export function deleteDocument(chatId, documentId) {
  return request(`/chats/${chatId}/documents/${documentId}`, {
    method: "DELETE",
  });
}

export function listMessages(chatId) {
  return request(`/chats/${chatId}/messages`);
}

export function sendMessage(chatId, question) {
  return request(`/chats/${chatId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question }),
  });
}

export async function streamMessage(chatId, question, onEvent) {
  const res = await fetch(`/chats/${chatId}/messages/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(await authHeaders()) },
    body: JSON.stringify({ question }),
  });

  if (!res.ok) {
    let message = res.statusText;
    try {
      const data = await res.json();
      if (data.detail) {
        message =
          typeof data.detail === "string"
            ? data.detail
            : JSON.stringify(data.detail);
      }
    } catch {
      // no JSON body, keep the status text
    }
    throw new Error(message);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });

    // Events end with a blank line. The last piece may be half-received, so keep it.
    const parts = buffer.split("\n\n");
    buffer = parts.pop();

    for (const part of parts) {
      if (part.startsWith("data: ")) {
        onEvent(JSON.parse(part.slice(6)));
      }
    }
  }
}
