// The single entry point through which a message reaches Fatma.
// Today it only prepends to an in-memory list: nothing leaves the browser.
// A real integration would replace this function with a call to a server.
export function deliver(inbox, message) {
  return [{ ...message, read: false }, ...inbox]
}
