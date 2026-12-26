const link = document.getElementById("downloadPDF");
let ready;

// Only load the offline rendering libraries when the published PDF is missing.
function loadScript(src) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.onload = resolve;
    script.onerror = reject;
    document.head.append(script);
  });
}

async function generate() {
  await Promise.all([
    loadScript("assets/vendor/html2canvas-pro.min.js"),
    loadScript("assets/vendor/jspdf.umd.min.js"),
    document.fonts.ready,
  ]);
  const render = window.html2canvas.default || window.html2canvas;
  const pdf = new window.jspdf.jsPDF({ unit: "mm", format: "a4" });
  const sheets = document.querySelectorAll(".sheet");
  for (const [index, sheet] of sheets.entries()) {
    const canvas = await render(sheet, {
      windowWidth: 900,
      windowHeight: 1200,
      scale: 2,
      logging: false,
      onclone(doc) {
        doc.documentElement.style.setProperty("--sans", "Arial, PingFang SC, Microsoft YaHei, sans-serif");
        doc.querySelectorAll(".sheet").forEach((el) => {
          el.style.cssText = "width:794px;min-height:1123px;padding:28px 38px;gap:10px;margin:0";
        });
        for (const svg of doc.querySelectorAll("svg")) {
          svg.setAttribute("xmlns", "http://www.w3.org/2000/svg");
          svg.style.setProperty("--blue", "#233df0");
        }
      },
    });
    if (index) pdf.addPage();
    const width = Math.min(210, (297 * canvas.width) / canvas.height);
    pdf.addImage(
      canvas.toDataURL("image/jpeg", 0.96),
      "JPEG",
      (210 - width) / 2,
      0,
      width,
      (width * canvas.height) / canvas.width,
    );
    canvas.width = canvas.height = 0;
  }
  return pdf.output("blob");
}

async function getPDF() {
  try {
    const response = await fetch(link.href, { cache: "no-cache" });
    if (response.ok) {
      const blob = await response.blob();
      if ((await blob.slice(0, 5).text()) === "%PDF-") return blob;
    }
  } catch (error) {
    console.warn(error);
  }
  link.textContent = "正在生成…";
  return generate();
}

link.addEventListener("click", async (event) => {
  if (location.protocol === "file:" || event.metaKey || event.ctrlKey) return;
  event.preventDefault();
  if (link.hasAttribute("aria-busy")) return;
  link.setAttribute("aria-busy", "true");
  link.textContent = "正在下载…";
  try {
    ready ||= getPDF().then((blob) => URL.createObjectURL(blob));
    const a = document.createElement("a");
    a.href = await ready;
    a.download = link.download;
    document.body.append(a);
    a.click();
    a.remove();
  } catch (error) {
    console.error(error);
    ready = null;
    alert("下载失败，请刷新后重试，或使用浏览器打印另存为 PDF。");
  } finally {
    link.removeAttribute("aria-busy");
    link.textContent = "下载 PDF ↓";
  }
});
