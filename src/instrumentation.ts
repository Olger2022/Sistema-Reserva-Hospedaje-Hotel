export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Node 27 sets null prototype on IncomingMessage.headers; Next.js 16.5.1 calls headers.hasOwnProperty()
    const http = await import("node:http");
    const serverProto = http.Server.prototype as unknown as {
      __hcPatchedEmit?: boolean;
      emit: (event: string, ...args: unknown[]) => boolean;
    };
    if (!serverProto.__hcPatchedEmit) {
      serverProto.__hcPatchedEmit = true;
      const origEmit = serverProto.emit;
      serverProto.emit = function (event: string, ...args: unknown[]) {
        if (event === "request") {
          const req = args[0] as { headers?: Record<string, unknown> } | undefined;
          if (req?.headers && Object.getPrototypeOf(req.headers) === null) {
            Object.setPrototypeOf(req.headers, Object.prototype);
          }
        }
        return origEmit.apply(this, [event, ...args]);
      };
    }
  }
}
