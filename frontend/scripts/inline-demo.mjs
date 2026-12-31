import { readFileSync, writeFileSync, copyFileSync } from "node:fs";
const dir = "demo";
const file = dir + "/index.html";
const html = readFileSync(file, "utf8").replace(
  /href="(?:\.\/|\/)([\w-]+\.(svg|png|ico))"/g,
  (_, name, ext) => {
    const type = ext === "svg" ? "image/svg+xml" : ext === "ico" ? "image/x-icon" : "image/png";
    return (
      'href="data:' +
      type +
      ";base64," +
      readFileSync(dir + "/" + name).toString("base64") +
      '"'
    );
  },
);
const credits = [
  "react",
  "react-dom",
  "scheduler",
  "bootstrap",
  "lucide-react",
  "@fontsource-variable/manrope",
  "@fontsource-variable/inter",
  "@twemoji/svg",
]
  .map(
    (pkg) =>
      pkg +
      "\n" +
      readFileSync(
        "node_modules/" +
          pkg +
          "/" +
          (pkg === "@twemoji/svg" ? "license" : "LICENSE"),
        "utf8",
      ),
  )
  .join("\n");
writeFileSync(
  file,
  html +
    "\n<!-- Twemoji by Twitter and contributors https://github.com/jdecked/twemoji CC BY 4.0 https://creativecommons.org/licenses/by/4.0/\n" +
    credits.replaceAll("--", "- -") +
    " -->",
);

copyFileSync(file, "../preview.html");
