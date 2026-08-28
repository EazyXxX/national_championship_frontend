import {
  awardHeadline,
  documentKindTitle,
  type AwardDocumentModel,
} from "./awardDocuments";

const WIDTH = 1754;
const HEIGHT = 1240;

function canvasToJpeg(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (file) => (file ? resolve(file) : reject(new Error("JPEG failed"))),
      "image/jpeg",
      0.92,
    );
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error("image"));
    image.src = src;
  });
}

export async function paintAwardSheet(
  doc: AwardDocumentModel,
): Promise<{ blob: Blob; width: number; height: number }> {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas");

  const w = WIDTH;
  const h = HEIGHT;
  const u = w / 100;
  const v = h / 100;
  const isDiploma = doc.kind === "diploma";
  const accent = isDiploma ? "#b45309" : "#b91c1c";
  const border = isDiploma ? "#92400e" : "#7f1d1d";
  const outline = isDiploma ? "#fbbf24" : "#fde68a";
  const serif = '"Times New Roman", Times, serif';

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = outline;
  ctx.lineWidth = 1.05 * u;
  ctx.strokeRect(2.9 * u, 2.9 * v, w - 5.8 * u, h - 5.8 * v);

  ctx.strokeStyle = border;
  ctx.lineWidth = 0.35 * u;
  ctx.strokeRect(4.7 * u, 4.7 * v, w - 9.4 * u, h - 9.4 * v);

  let y = 13.5 * v;
  try {
    const logo = await loadImage("/pankr_logo.png");
    const logoH = 8.9 * v;
    const logoW = logo.width * (logoH / Math.max(logo.height, 1));
    ctx.drawImage(logo, (w - logoW) / 2, y, logoW, logoH);
    y += logoH + 2.2 * v;
  } catch {
    y += 2.2 * v;
  }

  ctx.textAlign = "center";
  ctx.textBaseline = "top";

  const write = (
    text: string,
    size: number,
    color: string,
    gap: number,
    weight = "400",
    style = "normal",
    spacing = "0px",
  ) => {
    ctx.fillStyle = color;
    ctx.font = `${style} ${weight} ${size}px ${serif}`;
    ctx.letterSpacing = spacing;
    ctx.fillText(text, w / 2, y);
    y += size * 1.1 + gap;
  };

  write(
    "Федерация панкратиона".toUpperCase(),
    1.03 * u,
    "#7f1d1d",
    2.4 * v,
    "400",
    "normal",
    `${0.28 * 1.03 * u}px`,
  );
  write(
    documentKindTitle(doc.kind).toUpperCase(),
    3.65 * u,
    accent,
    2.4 * v,
    "700",
    "normal",
    `${0.18 * 3.65 * u}px`,
  );
  write("Награждается", 1.6 * u, "#111111", 1.5 * v, "400", "italic");
  write(doc.athleteName, 2.74 * u, "#111111", 0.6 * v, "700");
  if (doc.organization) {
    write(doc.organization, 1.37 * u, "#525252", 2.4 * v);
  } else {
    y += 1.8 * v;
  }
  write(awardHeadline(doc), 1.94 * u, "#111111", 1.8 * v, "600");
  write(doc.eventTitle, 1.6 * u, "#111111", 0.8 * v);
  write(
    `${doc.disciplineTitle} · ${doc.categoryLabel}`,
    1.25 * u,
    "#404040",
    0,
  );

  ctx.letterSpacing = "0px";
  ctx.font = `400 ${1.25 * u}px ${serif}`;
  ctx.fillStyle = "#111111";
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillText(doc.eventLocation, 6.8 * u, h - 9.7 * v);
  ctx.textAlign = "right";
  ctx.fillText(doc.eventDate, w - 6.8 * u, h - 9.7 * v);

  return { blob: await canvasToJpeg(canvas), width: w, height: h };
}
