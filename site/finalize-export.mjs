import { readFile, writeFile } from "node:fs/promises";

// Next.js adds this tag to the exported error document independently of page metadata.
// The static host still serves this document with an HTTP 404 response.
const errorPage = new URL("./out/404.html", import.meta.url);
const html = await readFile(errorPage, "utf8");
const robotsTag = '<meta name="robots" content="noindex"/>';
const serializedRobotsTag = String.raw`[\"$\",\"meta\",null,{\"name\":\"robots\",\"content\":\"noindex\"}]`;
const finalHtml = html.replace(robotsTag, "").replace(serializedRobotsTag, "null");

if (finalHtml !== html) {
  await writeFile(errorPage, finalHtml);
}
