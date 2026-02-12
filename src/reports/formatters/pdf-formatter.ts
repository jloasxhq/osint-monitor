import { createChildLogger } from "../../utils/logger.js";

const log = createChildLogger("pdf-formatter");

/**
 * Generate a PDF from an HTML string using Puppeteer.
 * Returns the PDF as a Buffer.
 *
 * Falls back gracefully if Puppeteer/Chromium is not available.
 */
export async function generatePdf(html: string): Promise<Buffer> {
  let puppeteer: typeof import("puppeteer-core");
  let chromium: typeof import("@sparticuz/chromium");

  try {
    puppeteer = await import("puppeteer-core");
    chromium = await import("@sparticuz/chromium");
  } catch {
    throw new Error(
      "PDF generation requires puppeteer-core and @sparticuz/chromium. Run: npm install puppeteer-core @sparticuz/chromium"
    );
  }

  log.info("Launching headless browser for PDF generation");

  const browser = await puppeteer.default.launch({
    args: chromium.default.args,
    defaultViewport: { width: 1280, height: 900 },
    executablePath: await chromium.default.executablePath(),
    headless: true,
  });

  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0" });

    const pdf = await page.pdf({
      format: "A4",
      margin: {
        top: "1.5cm",
        right: "1.5cm",
        bottom: "1.5cm",
        left: "1.5cm",
      },
      printBackground: true,
      displayHeaderFooter: true,
      headerTemplate: `
        <div style="font-size:8px;color:#94a3b8;text-align:center;width:100%;padding:0 1.5cm;">
          OSINT Monitor — Intelligence Report
        </div>`,
      footerTemplate: `
        <div style="font-size:8px;color:#94a3b8;text-align:center;width:100%;padding:0 1.5cm;">
          Page <span class="pageNumber"></span> of <span class="totalPages"></span>
        </div>`,
    });

    log.info(`PDF generated: ${pdf.length} bytes`);
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}
