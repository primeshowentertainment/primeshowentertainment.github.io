import assert from "node:assert/strict";
import test from "node:test";

const developmentPreviewMeta =
  /<meta(?=[^>]*\bname=["']codex-preview["'])(?=[^>]*\bcontent=["']development["'])[^>]*>/i;

test("renders development preview metadata", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  const response = await worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );

  assert.equal(response.status, 200);
  assert.match(
    response.headers.get("content-type") ?? "",
    /^text\/html\b/i,
  );
  assert.match(await response.text(), developmentPreviewMeta);
});

test("renders every public route without server errors", async () => {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("routes", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);
  const routes = [
    "/", "/about", "/services", "/services/production", "/services/distribution",
    "/services/exhibition", "/prime-hub", "/prime-hub/articles/building-the-world-of-hanuman",
    "/prime-hub/quizzes/hanuman-ultimate-fan", "/movies/hanuman", "/movies/hanuman-ii", "/movies/srimathi", "/movies/404", "/movies/rustum", "/contact",
  ];
  for (const route of routes) {
    const response = await worker.fetch(new Request(`http://localhost${route}`, { headers: { accept: "text/html" } }), { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } }, { waitUntil() {}, passThroughOnException() {} });
    assert.equal(response.status, 200, route);
    const html = await response.text();
    assert.match(html, /<main\b/i, route);
    assert.doesNotMatch(html, /Application error|Internal Server Error/i, route);
    const brandImages = Array.from(html.matchAll(/<img\b[^>]*\bsrc="\/images\/primeshow-logo-white\.webp"[^>]*>/gi));
    assert.ok(brandImages.length >= 1, `Correct shared brand on ${route}`);
    if (route === "/") assert.ok(brandImages.length >= 2, "Header and footer both use the new brand");
    if (route === "/" || route === "/services/production") {
      assert.match(html, /\/movies\/404/, route);
      assert.match(html, /\/movies\/rustum/, route);
    }
    if (route === "/movies/404") {
      assert.match(html, /Ash K Pasha/, route);
      assert.match(html, /Akhil Raj Uddemari/, route);
    }
    if (route === "/movies/rustum") {
      assert.match(html, /Kanishka Gandham/, route);
      assert.match(html, /Nikhil/, route);
    }
    if (route === "/" || route === "/contact") {
      const collaborateUrl = "https://script.google.com/macros/s/AKfycbxGYNv9LqcBffAFVGYINBUrF_KaTYBKoG9mo4Q63d8hyUuXx7ptkaCzsi4RR6JOyV4J/exec";
      const portalLinks = Array.from(html.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>/gi)).filter((match) => match[1] === collaborateUrl);
      assert.equal(portalLinks.length, 2, `Desktop and mobile Collaborate links on ${route}`);
    }
  }
});
