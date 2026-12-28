// The single entry point through which a message reaches Fatma's box, inside
// the application. When real sending is on, delivery.js also sends the code
// by SMS or mail; this box keeps its copy, so the demo never depends on it.
export function deliver(inbox, message) {
  return [{ ...message, read: false }, ...inbox]
}
