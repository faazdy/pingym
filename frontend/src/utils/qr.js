import qrcode from "qrcode-generator";

const QUIET_ZONE = 4; // margen en blanco que exige el estándar, en módulos

/** Cuadrados negros de un código QR: { size, cells: [{ x, y }] }, con el margen incluido. */
export const createQr = (text) => {
  const code = qrcode(0, "M");
  code.addData(text);
  code.make();
  const modules = code.getModuleCount();
  const cells = [];
  for (let y = 0; y < modules; y++) {
    for (let x = 0; x < modules; x++) {
      if (code.isDark(y, x)) cells.push({ x: x + QUIET_ZONE, y: y + QUIET_ZONE });
    }
  }
  return { size: modules + QUIET_ZONE * 2, cells };
};

export const toSvgPath = ({ cells }) => cells.map(({ x, y }) => `M${x} ${y}h1v1h-1z`).join("");

/** Descarga el código como imagen PNG. */
export const downloadPng = ({ size, cells }, fileName) => {
  const scale = 24;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size * scale;
  const context = canvas.getContext("2d");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#000";
  cells.forEach(({ x, y }) => context.fillRect(x * scale, y * scale, scale, scale));

  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = fileName;
  link.click();
};
