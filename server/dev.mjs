import { createServer } from "node:http";
import { handle } from "./lib/production.mjs";

const port = Number(process.env.PORT ?? 8787);
createServer(async (req, res) => {
  try {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 256 * 1024) {
        res.writeHead(413);
        res.end();
        return;
      }
      chunks.push(chunk);
    }
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const request = new Request("http://127.0.0.1:" + port + req.url, { method: req.method, headers: req.headers, body });
    const result = await handle(request);
    res.writeHead(result.status, Object.fromEntries(result.headers));
    res.end(Buffer.from(await result.arrayBuffer()));
  } catch {
    res.writeHead(500);
    res.end();
  }
}).listen(port, "127.0.0.1", () => console.log("OpenLearning API listening on http://127.0.0.1:" + port));
