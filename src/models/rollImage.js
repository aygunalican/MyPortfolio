import rollSrc from "../assets/images/contact-roll.png";

let cache = null;


export const loadRoll = () => {
  if (cache) return cache;
  cache = new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      const src = document.createElement("canvas");
      src.width = w;
      src.height = h;
      const sx = src.getContext("2d", { willReadFrequently: true });
      sx.drawImage(img, 0, 0);
      const data = sx.getImageData(0, 0, w, h);
      const d = data.data;

      let minX = w;
      let minY = h;
      let maxX = 0;
      let maxY = 0;
      for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const i = (y * w + x) * 4;
          const r = d[i];
          const g = d[i + 1];
          const b = d[i + 2];
          const a = d[i + 3];
      
          const bg =
            a < 24 || (r > 214 && Math.abs(r - g) < 7 && Math.abs(g - b) < 7);
          if (bg) {
            d[i + 3] = 0;
            continue;
          }
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
      sx.putImageData(data, 0, 0);

      const cw = maxX - minX + 1;
      const ch = maxY - minY + 1;
      const out = document.createElement("canvas");
      out.width = ch;
      out.height = cw;
      const ox = out.getContext("2d");
      ox.translate(ch / 2, cw / 2);
      ox.rotate(Math.PI / 2);
      ox.drawImage(src, minX, minY, cw, ch, -cw / 2, -ch / 2, cw, ch);

      resolve({ canvas: out, url: out.toDataURL("image/png"), aspect: ch / cw });
    };
    img.onerror = reject;
    img.src = rollSrc;
  });
  return cache;
};