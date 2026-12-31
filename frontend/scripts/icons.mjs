import { Resvg } from "@resvg/resvg-js";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const svg = readFileSync("src/assets/brandmark.svg");
function render(width) {
  return new Resvg(svg, { fitTo: { mode: "width", value: width } })
    .render()
    .asPng();
}
function ico(sizes) {
  const images = sizes.map(render);
  const header = Buffer.alloc(6 + 16 * sizes.length);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = header.length;
  images.forEach((image, i) => {
    const pos = 6 + i * 16;
    header[pos] = header[pos + 1] = sizes[i] % 256;
    header.writeUInt16LE(1, pos + 4);
    header.writeUInt16LE(32, pos + 6);
    header.writeUInt32LE(image.length, pos + 8);
    header.writeUInt32LE(offset, pos + 12);
    offset += image.length;
  });
  return Buffer.concat([header, ...images]);
}
writeFileSync("src/assets/favicon-small.png", render(32));
writeFileSync("src/assets/apple-touch-icon.png", render(180));
mkdirSync("public", { recursive: true });
writeFileSync("public/favicon.ico", ico([16, 32, 48]));
