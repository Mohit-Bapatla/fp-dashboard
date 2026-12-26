export function taskLink(path: string, id: string) {
  const encoded = encodeURIComponent(id);
  return path + "?task=" + encoded + "#task-" + encoded;
}

// Existing notifications and bookmarks predate task pagination. An anchor
// cannot reach the server, so recover the missing page once after navigation.
export function legacyTaskTarget(hash: string, current: string | null) {
  const id = /^#task-([a-z0-9_-]{1,256})$/i.exec(hash)?.[1];
  return id && id !== current ? id : null;
}
