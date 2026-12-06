// Vista cenital de un circuito para revisar el terreno, el agua y los saltos: npx tsx scripts/foto-aerea.ts <urlBase> <circuito> <salida.png> [x,z,alto,ancho]
import { writeFileSync } from "node:fs";
import { chromium } from "playwright-core";

const [base = "http://localhost:5173", track = "cresta-del-paramo", out = "/tmp/aerea.png", vista = "0,98,900,800"] = process.argv.slice(2);
const [cx, cz, alto, ancho] = vista.split(",").map(Number) as [number, number, number, number];
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH ?? "/usr/bin/google-chrome",
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"],
});
const ctx = await browser.newContext({ viewport: { width: 900, height: 900 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
page.on("pageerror", (e) => console.error("pageerror:", e.message));
await page.goto(`${base}/?track=${track}&foto=0,0,0`);
await page.waitForFunction(() => (window as unknown as { __escena?: unknown }).__escena, null, { timeout: 60000 });
await page.waitForTimeout(2500);
await page.addStyleTag({ content: "#hud, #countdown, #loading, #touch-help { display: none !important }" });
const url = await page.evaluate(
  ([x, z, h, w]) => {
    const { scene, camera, renderer } = (window as unknown as { __escena: { scene: any; camera: any; renderer: any } }).__escena;
    scene.fog = null;
    const cam = camera.clone();
    cam.far = 5000;
    cam.fov = 2 * Math.atan(w / 2 / h) * (180 / Math.PI);
    cam.aspect = 1;
    cam.updateProjectionMatrix();
    cam.position.set(x, h, z);
    cam.up.set(0, 0, 1);
    cam.lookAt(x, 0, z);
    renderer.render(scene, cam);
    return renderer.domElement.toDataURL("image/png") as string;
  },
  [cx, cz, alto, ancho],
);
writeFileSync(out, Buffer.from(url.split(",")[1]!, "base64"));
await browser.close();
console.log(out);
