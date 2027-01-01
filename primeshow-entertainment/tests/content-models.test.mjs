import assert from "node:assert/strict";
import test from "node:test";
import { getContentRepository } from "../lib/content/index.js";
import { validateRepository } from "../lib/content/validate.js";
import { matchesProduction } from "../content/movies.js";
import { homeContent } from "../content/home.js";
import { quizzes, upcomingProjects } from "../content/hub.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("static content satisfies the CMS contract", () => {
  const result = validateRepository(getContentRepository());
  assert.equal(result.valid, true, result.errors.join("\n"));
});

test("Home uses the current BRB poster and Distribution catalogue artwork", () => {
  const brb = homeContent.productions.find((movie) => movie.title === "Billa Ranga Baasha");
  assert.equal(brb?.poster, "/images/posters/brb-optimized.webp");
  assert.ok(homeContent.distribution.length >= 10);
  assert.ok(homeContent.distribution.every((movie) => movie.distributionPoster));
});

test("Manjumal Boys is included as a 2024 Regional distribution title", () => {
  const manjumalBoys = homeContent.distribution.find((movie) => movie.slug === "manjumal-boys");
  assert.equal(manjumalBoys?.title, "Manjumal Boys");
  assert.equal(manjumalBoys?.year, "2024");
  assert.equal(manjumalBoys?.territory, "Regional");
  assert.equal(manjumalBoys?.distributionPoster, "/images/distribution/manjumal-boys.webp");
});

test("Exhibition gallery uses the four dedicated supplied images", () => {
  const source = fs.readFileSync(new URL("../components/services/ServicesExperience.jsx", import.meta.url), "utf8");
  for (const image of ["interior", "premiere", "audience", "screen"]) {
    assert.match(source, new RegExp(`/images/exhibition-${image}\\.webp`));
  }
  assert.doesNotMatch(source, /key: "red-carpet"/);
});

test("Primeverse uses dedicated Hanuman, SYG, and BRB posters", () => {
  assert.equal(quizzes.find((quiz) => quiz.movieSlug === "hanuman")?.image, "/images/posters/hanuman.webp");
  assert.equal(upcomingProjects.find((movie) => movie.slug === "syg")?.poster, "/images/posters/syg.webp");
  assert.equal(upcomingProjects.find((movie) => movie.slug === "brb")?.poster, "/images/posters/brb-optimized.webp");
});

test("SYG and BRB detail pages use their dedicated hero artwork", () => {
  const syg = getContentRepository().getMovie("syg");
  const brb = getContentRepository().getMovie("brb");
  assert.equal(syg?.heroImage, "/images/hero-syg-optimized.webp");
  assert.equal(brb?.heroImage, "/images/hero-brb-optimized.webp");
  const detailSource = fs.readFileSync(new URL("../components/services/MovieDetail.jsx", import.meta.url), "utf8");
  assert.match(detailSource, /movie\.heroImage/);
});

test("HanuMan detail page uses its dedicated hero and supplied gallery", () => {
  const hanuman = getContentRepository().getMovie("hanuman");
  assert.equal(hanuman?.heroImage, "/images/hero-hanuman-optimized.webp");
  assert.deepEqual(
    hanuman?.gallery?.map((item) => item.image),
    [
      "/images/movies/hanuman/gallery-1.webp",
      "/images/movies/hanuman/gallery-2.webp",
      "/images/movies/hanuman/gallery-3.webp",
    ],
  );
  const detailSource = fs.readFileSync(new URL("../components/services/MovieDetail.jsx", import.meta.url), "utf8");
  assert.match(detailSource, /movie\.gallery/);
});

test("SYG detail page uses the three supplied gallery images", () => {
  const syg = getContentRepository().getMovie("syg");
  assert.deepEqual(
    syg?.gallery?.map((item) => item.image),
    [
      "/images/movies/syg/gallery-1.webp",
      "/images/movies/syg/gallery-2.webp",
      "/images/movies/syg/gallery-3.webp",
    ],
  );
});

test("BRB detail page uses the three supplied gallery images", () => {
  const brb = getContentRepository().getMovie("brb");
  assert.deepEqual(
    brb?.gallery?.map((item) => item.image),
    [
      "/images/movies/brb/gallery-1.webp",
      "/images/movies/brb/gallery-2.webp",
      "/images/movies/brb/gallery-3.webp",
    ],
  );
});

test("Production uses full SYG and BRB names and disables the Darling, House Arrest, and BFH detail pages", () => {
  const repository = getContentRepository();
  assert.equal(repository.getMovie("syg")?.title, "Sambarala Yeti Gattu");
  assert.equal(repository.getMovie("brb")?.title, "Billa Ranga Baasha");
  assert.equal(repository.getMovie("darling")?.hasDetailPage, false);
  assert.equal(repository.getMovie("house-arrest")?.hasDetailPage, false);
  assert.equal(repository.getMovie("bfh")?.hasDetailPage, false);
  assert.ok(homeContent.productions.some((movie) => movie.title === "Sambarala Yeti Gattu"));
  assert.ok(homeContent.productions.some((movie) => movie.title === "Billa Ranga Baasha"));
  const pageSource = fs.readFileSync(new URL("../app/movies/[slug]/page.js", import.meta.url), "utf8");
  assert.match(pageSource, /movie\.hasDetailPage === false/);
});

test("Only the approved films have movie detail pages", () => {
  const repository = getContentRepository();
  const enabledSlugs = repository.getMovies()
    .filter((movie) => movie.hasDetailPage !== false)
    .map((movie) => movie.slug)
    .sort();
  assert.deepEqual(enabledSlugs, ["404", "brb", "hanuman", "hanuman-ii", "rustum", "srimathi", "syg"]);
  const sitemapSource = fs.readFileSync(new URL("../app/sitemap.js", import.meta.url), "utf8");
  assert.match(sitemapSource, /movie\.hasDetailPage!==false/);
});

test("Primeverse lists HanuMan's two National Film Awards", async () => {
  const { awards } = await import("../content/hub.js");
  const hanumanAward = awards.find((award) => award.id === "hanuman-national-recognition");
  assert.match(hanumanAward?.description ?? "", /Best Film in AVGC/);
  assert.match(hanumanAward?.description ?? "", /Best Action Direction/);
});

test("Primeverse articles use the supplied HanuMan and distribution artwork", async () => {
  const { articles } = await import("../content/hub.js");
  assert.equal(
    articles.find((article) => article.slug === "building-the-world-of-hanuman")?.image,
    "/images/articles/building-world-of-hanuman.webp",
  );
  assert.equal(
    articles.find((article) => article.slug === "cinema-without-borders")?.image,
    "/images/articles/cinema-without-borders.webp",
  );
});

test("Primeverse uses the supplied Sculpting Light behind-the-scenes image", async () => {
  const { galleries } = await import("../content/hub.js");
  const sculptingLight = galleries.find((item) => item.id === "light");
  assert.equal(sculptingLight?.image, "/images/primeverse/sculpting-light.webp");
  assert.equal(sculptingLight?.position, "center center");
});

test("Primeverse quiz routes contact and score messages to the official WhatsApp number", () => {
  const source = fs.readFileSync(new URL("../components/hub/QuizExperience.jsx", import.meta.url), "utf8");
  assert.match(source, /createWhatsAppUrl\(\s*siteConfig\.whatsapp/);
  assert.match(source, /\+91 78429 85404/);
  assert.match(source, /Share on WhatsApp/);
});

test("All standalone detail routes include the sticky main header", () => {
  const layouts = [
    "../app/movies/[slug]/layout.js",
    "../app/prime-hub/articles/[slug]/layout.js",
    "../app/prime-hub/quizzes/[slug]/layout.js",
  ];
  for (const layout of layouts) {
    const source = fs.readFileSync(new URL(layout, import.meta.url), "utf8");
    assert.match(source, /SiteHeader/);
    assert.match(source, /primaryNavigation/);
  }
  const contactSource = fs.readFileSync(new URL("../components/contact/ContactExperience.jsx", import.meta.url), "utf8");
  assert.match(contactSource, /SiteHeader/);
});

test("Sticky navigation retains its styling and the new wordmark is not displaced", () => {
  const styles = fs.readFileSync(new URL("../app/globals.css", import.meta.url), "utf8");
  assert.match(styles, /\.site-header\.is-scrolled\{[\s\S]*?background:transparent!important/);
  assert.match(styles, /\.brand-logo\s*\{[^}]*object-fit:contain;[^}]*transform:none;/);
  assert.doesNotMatch(styles, /\.site-header \.brand-logo\s*\{[^}]*transform:/);
});

test("Shared brand uses the white logo on dark surfaces and preserves the black variant for light surfaces", () => {
  const brandSource = fs.readFileSync(new URL("../components/layout/Brand.jsx", import.meta.url), "utf8");
  const theme = fs.readFileSync(new URL("../app/theme.css", import.meta.url), "utf8");
  const layoutSource = fs.readFileSync(new URL("../app/layout.js", import.meta.url), "utf8");
  const manifestSource = fs.readFileSync(new URL("../app/manifest.js", import.meta.url), "utf8");
  assert.match(brandSource, /surface = "dark"/);
  assert.match(brandSource, /surface === "light" \? "\/images\/primeshow-logo-black\.png" : "\/images\/primeshow-logo-white\.webp"/);
  assert.match(theme, /html\[data-theme="light"\] \.site-header\{background:rgba\(5,4,3,/);
  assert.match(theme, /html\[data-theme="light"\] footer\{background:#050403/);
  assert.match(layoutSource, /logo:.*[\s\S]*?\/images\/primeshow-logo-black\.png/);
  assert.match(layoutSource, /\/favicon-v4\.png/);
  assert.match(manifestSource, /\/favicon-v4\.png/);

  const white = fs.readFileSync(path.join(projectRoot, "public/images/primeshow-logo-white.webp"));
  assert.equal(white.subarray(0, 4).toString(), "RIFF");
  assert.equal(white.subarray(8, 12).toString(), "WEBP");
  assert.ok(white.length < 100_000);
  for (const [file, width, height] of [
    ["public/images/primeshow-logo-black.png", 900, 162],
    ["public/favicon-v4.png", 64, 64],
  ]) {
    const png = fs.readFileSync(path.join(projectRoot, file));
    assert.equal(png.subarray(1, 4).toString(), "PNG");
    assert.equal(png.readUInt32BE(16), width);
    assert.equal(png.readUInt32BE(20), height);
    assert.equal(png[25], 6, "RGBA transparency");
  }
});

test("Primary hero and BRB artwork use lightweight WebP assets", () => {
  const optimizedAssets = [
    "public/images/hero-brb-optimized.webp",
    "public/images/hero-syg-optimized.webp",
    "public/images/hero-hanuman-optimized.webp",
    "public/images/posters/brb-optimized.webp",
  ];

  for (const asset of optimizedAssets) {
    const bytes = fs.statSync(path.join(projectRoot, asset)).size;
    assert.ok(bytes < 500_000, `${asset} is ${bytes} bytes; expected under 500 KB`);
  }

  const activeContent = [
    fs.readFileSync(path.join(projectRoot, "content/home.js"), "utf8"),
    fs.readFileSync(path.join(projectRoot, "content/movies.js"), "utf8"),
  ].join("\n");
  assert.doesNotMatch(activeContent, /hero-slide-[123]\.png|posters\/brb\.png/);
});

test("Every public asset is referenced by the website source", () => {
  const sourceDirectories = ["app", "components", "content", "lib", "styles"];
  const sourceFiles = [];

  const collectFiles = (directory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) collectFiles(fullPath);
      else sourceFiles.push(fullPath);
    }
  };

  for (const directory of sourceDirectories) collectFiles(path.join(projectRoot, directory));
  const source = sourceFiles.map((file) => fs.readFileSync(file, "utf8")).join("\n");
  const publicRoot = path.join(projectRoot, "public");
  const publicFiles = [];

  const collectPublicFiles = (directory) => {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const fullPath = path.join(directory, entry.name);
      if (entry.isDirectory()) collectPublicFiles(fullPath);
      else publicFiles.push(fullPath);
    }
  };

  collectPublicFiles(publicRoot);
  const unusedAssets = publicFiles
    .map((file) => `/${path.relative(publicRoot, file).split(path.sep).join("/")}`)
    .filter((assetPath) => !source.includes(assetPath));
  assert.deepEqual(unusedAssets, []);
});

test("Srimathi and Hanuman II are correctly classified across the production slate", () => {
  const repo = getContentRepository();
  const srimathi = repo.getMovie("srimathi");
  const hanumanII = repo.getMovie("hanuman-ii");
  assert.equal(repo.getMovie("hanuman").status, "Released");
  assert.equal(srimathi.status, "Released");
  assert.equal(srimathi.releaseFormat, "OTT");
  assert.equal(srimathi.year, null);
  assert.equal(hanumanII.status, "Pre-Production");
  assert.equal(hanumanII.territory, "Pan India");
  assert.ok(matchesProduction(srimathi, "Srimathi", "Released"));
  assert.ok(matchesProduction(srimathi, "", "OTT"));
  assert.ok(matchesProduction(srimathi, "", "Movies"));
  assert.ok(!matchesProduction(srimathi, "", "Upcoming"));
  assert.ok(matchesProduction(hanumanII, "Rise of Vanaras", "Upcoming"));
  assert.ok(matchesProduction(hanumanII, "", "Pan India"));
  assert.ok(!matchesProduction(hanumanII, "", "Released"));
  assert.ok(upcomingProjects.some(movie => movie.slug === "hanuman-ii"));
  assert.ok(!upcomingProjects.some(movie => movie.slug === "srimathi"));
  for (const movie of [srimathi, hanumanII]) {
    assert.ok(homeContent.productions.some(entry => entry.slug === movie.slug && entry.poster === movie.poster));
    assert.ok(movie.posterHero);
    assert.equal(movie.trailer, null);
    assert.equal(fs.statSync(path.join(projectRoot, "public", movie.poster)).size > 0, true);
  }
});

test("#404 and Rustum appear as upcoming Telugu films with official posters and credits", () => {
  const repo = getContentRepository();
  const entries = [
    ["404", "#404", ["Dr. Rajasekkar", "Akhil Raj Uddemari"], "Ash K Pasha"],
    ["rustum", "Rustum", ["Nikhil"], "Kanishka Gandham"],
  ];
  for (const [slug, title, cast, director] of entries) {
    const movie = repo.getMovie(slug);
    assert.equal(movie.title, title);
    assert.equal(movie.status, "Pre-Production");
    assert.deepEqual(movie.languages, ["Telugu"]);
    assert.equal(movie.language, "Telugu");
    assert.equal(movie.releaseDate, null);
    assert.equal(movie.poster, `/images/posters/${slug}.webp`);
    assert.equal(movie.heroImage, movie.poster);
    assert.equal(movie.posterHero, true);
    assert.equal(movie.hasDetailPage !== false, true);
    assert.deepEqual(movie.cast, cast);
    assert.deepEqual(movie.crew, [`${director} — Writer & Director`, "K. Niranjan Reddy — Producer", "Chaitanya Reddy — Producer"]);
    assert.equal(movie.trailer, null);
    assert.ok(matchesProduction(movie, slug, "Upcoming"));
    assert.ok(matchesProduction(movie, "", "Movies"));
    assert.ok(!matchesProduction(movie, "", "Released"));
    assert.ok(!matchesProduction(movie, "", "Pan India"));
    assert.ok(!matchesProduction(movie, "", "OTT"));
    assert.ok(homeContent.productions.some(entry => entry.slug === slug && entry.poster === movie.poster));
    assert.ok(upcomingProjects.some(entry => entry.slug === slug && entry.poster === movie.poster));
    const asset = fs.readFileSync(path.join(projectRoot, "public", movie.poster));
    assert.ok(asset.length > 0 && asset.length < 500_000);
    assert.equal(asset.subarray(0, 4).toString(), "RIFF");
    assert.equal(asset.subarray(8, 12).toString(), "WEBP");
  }
});
