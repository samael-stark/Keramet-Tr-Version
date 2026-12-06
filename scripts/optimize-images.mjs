// Creates small WebP copies of the site's static images in public/img/opt/.
// Run after adding or replacing an image in public/img:
//   node scripts/optimize-images.mjs
// Originals are kept; the site uses the /img/opt/ versions.
import { mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const SRC = path.resolve("public/img");
const OUT = path.join(SRC, "opt");

// [source (relative to public/img), output base name, widths, quality]
const JOBS = [
  ["BannerOne.jpg", "banner-one", [800, 1600], 62],
  ["BannerTwo.jpg", "banner-two", [800, 1600], 62],
  ["BannerThree.jpg", "banner-three", [800, 1600], 62],
  ["Kerametlogo.png", "logo", [192], 85],

  ["Categories/mamluk.JPG", "cat-mamluk", [440], 62],
  ["Categories/sultani.JPG", "cat-sultani", [440], 62],
  ["Categories/pazyryk.JPG", "cat-pazyryk", [440], 62],
  ["Categories/Gabbeh.JPG", "cat-gabbeh", [440], 62],
  ["Categories/bakhtiari.jpg", "cat-bakhtiari", [440], 62],
  ["Categories/striped.jpg", "cat-striped", [440], 62],
  ["Categories/kazak.jpg", "cat-sirvan", [440], 62],
  ["Categories/treeoflife.jpg", "cat-treeoflife", [440], 62],
  ["Categories/Hamyab.jpg", "cat-hamyab", [440], 62],
  ["Categories/BİLİCİK.jpg", "cat-bilicik", [440], 62],
  ["Categories/kilim .jpg", "cat-kilim", [440], 62],
  ["Categories/runnerrugs.jpg", "cat-runner", [440], 62],
  ["Categories/Karakul.JPG", "cat-karakul", [440], 62],
  ["Categories/Karabağ.jpg", "cat-karabag", [440], 62],
  ["Categories/Khorjin.jpg", "cat-khorjin", [440], 62],
  ["Categories/pictorialbirds.JPG", "cat-birds", [440], 62],
  ["Categories/suzani.jpg", "cat-suzani", [440], 62],
  ["Categories/overdye.jpg", "cat-overdye", [440], 62],

  ["reviews/review1.jpg", "review1", [160], 72],
  ["reviews/review2.jpg", "review2", [160], 72],
  ["reviews/review3.jpg", "review3", [160], 72],
  ["reviews/review4.jpg", "review4", [160], 72],
  ["reviews/review5.jpg", "review5", [160], 72],
  ["reviews/review6.jpg", "review6", [160], 72],
];

await mkdir(OUT, { recursive: true });

for (const [file, name, widths, quality] of JOBS) {
  for (const width of widths) {
    const suffix = widths.length > 1 ? `-${width}` : "";
    const target = path.join(OUT, `${name}${suffix}.webp`);
    const info = await sharp(path.join(SRC, file))
      .rotate() // respect camera orientation
      .resize({ width, withoutEnlargement: true })
      .webp({ quality, effort: 6 })
      .toFile(target);
    console.log(`${path.basename(target).padEnd(26)} ${Math.round(info.size / 1024)} KB`);
  }
}
