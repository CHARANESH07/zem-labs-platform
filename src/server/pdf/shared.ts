import fs from "node:fs";
import path from "node:path";

// Shared PDF rendering infrastructure (spec §2): local DejaVuSans fonts,
// the real ZEM Labs logo, and the common design-system CSS used by every
// template. No network font imports — everything is embedded as data URIs so
// rendering is offline-safe and reproducible.

const FONTS_DIR = path.join(process.cwd(), "src", "server", "pdf", "fonts");
const LOGO_PATH = path.join(process.cwd(), "public", "zemlabs-logo.jpeg");

function asDataUri(file: string, mime: string): string {
  const buf = fs.readFileSync(file);
  return `data:${mime};base64,${buf.toString("base64")}`;
}

/** Logo image as a data URI (falls back to empty string if file is missing). */
export function logoDataUri(): string {
  if (!fs.existsSync(LOGO_PATH)) return "";
  return asDataUri(LOGO_PATH, "image/jpeg");
}

/** `<img>` tag for the logo; position/size is controlled by the `.logo` CSS class per template. */
export function logoHtml(className = "logo"): string {
  const uri = logoDataUri();
  if (!uri) return `<div class="${className}" style="display:flex;align-items:center;justify-content:center;color:#fff;font-weight:700;background:var(--navy);border-radius:4pt">ZL</div>`;
  return `<img class="${className}" src="${uri}" alt="">`;
}

/** @font-face rules embedding DejaVuSans locally (spec §2.3). */
export function fontFaces(): string {
  const sans = path.join(FONTS_DIR, "DejaVuSans.ttf");
  const bold = path.join(FONTS_DIR, "DejaVuSans-Bold.ttf");
  if (!fs.existsSync(sans) || !fs.existsSync(bold)) {
    throw new Error("DejaVu font files missing under src/server/pdf/fonts — run the font setup step");
  }
  return `
@font-face{font-family:'DejaVuSans';src:url('${asDataUri(sans, "font/ttf")}') format('truetype');font-weight:normal;font-style:normal;font-display:block;}
@font-face{font-family:'DejaVuSans';src:url('${asDataUri(bold, "font/ttf")}') format('truetype');font-weight:bold;font-style:normal;font-display:block;}`.trim();
}

/**
 * Common design-system CSS (spec §2.2/§2.6) shared by all templates.
 * Templates append their own geometry (page sizes, logo placement, band
 * heights) and per-document overrides after this block.
 */
export function baseCss(): string {
  return `
:root{--navy:#0b1f3a;--blue:#1565d8;--light-blue:#eef4ff;--slate:#667085;--body:#172033;--gray:#cbd5e1;--white:#fff}
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'DejaVuSans',sans-serif;color:var(--body);line-height:1.4}
.band{background:var(--navy);color:var(--slate);padding:4pt 8pt;font-size:6.7pt;font-weight:bold;text-transform:uppercase;letter-spacing:0.5px}
.info-box{background:var(--light-blue);border:1pt solid var(--blue);padding:8pt;margin-bottom:8pt}
.info-row{display:flex;gap:16pt;margin-bottom:4pt}
.info-label{color:var(--slate);font-size:6.5pt}
.info-value{color:var(--body);font-size:8pt;font-weight:500}
.two-col{display:flex;gap:16pt}
.col{flex:1}
.from-col{background:var(--navy);color:var(--slate);padding:8pt}
.to-col{background:var(--light-blue);border:1pt solid var(--blue);padding:8pt}
.table{width:100%;border-collapse:collapse;margin-top:8pt}
.table th{background:var(--navy);color:var(--slate);font-weight:bold;border-bottom:1pt solid var(--blue)}
.table td{border-bottom:0.5pt solid var(--gray)}
.table .num{text-align:right;font-family:Helvetica,Arial,sans-serif}
.totals-box{background:var(--light-blue);border:1pt solid var(--blue);padding:8pt;margin-top:12pt}
.totals-row{display:flex;justify-content:space-between;padding:4pt 0}
.totals-row.grand{border-top:1pt solid var(--blue);margin-top:4pt;padding-top:8pt;font-weight:700}
.payment-details{margin-top:12pt}
.payment-details h4{font-size:7pt;color:var(--slate);text-transform:uppercase;margin-bottom:4pt}
.sig-block{margin-top:24pt}
.signature-row{display:flex;gap:32pt;margin-top:12pt}
.sig-col{flex:1}
.sig-band{background:var(--navy);color:var(--slate);padding:8pt;font-size:6.7pt;font-weight:bold;text-transform:uppercase}
.underline{display:inline-block}
.running-head{position:absolute;top:45.9pt;right:45.4pt;font-size:7pt;color:var(--slate);text-align:right;line-height:1.3}
.running-title{display:block;font-weight:700;color:var(--slate)}
.header-rule{margin-top:94pt;border-top:1.1pt solid var(--blue)}
.footer{position:absolute;bottom:26.2pt;left:45.4pt;right:45.4pt;font-size:6.2pt;color:var(--slate);display:flex;justify-content:space-between}
.logo{position:absolute;top:45.9pt;left:51.4pt;width:110.5pt;height:72.8pt;object-fit:contain}
.page-break{page-break-before:always}`.trim();
}