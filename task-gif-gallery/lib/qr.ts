import QRCode from "qrcode";

/** Encode URL as PNG data URL for <img src>. */
export async function qrCodeDataUrl(url: string): Promise<string> {
  return QRCode.toDataURL(url, {
    errorCorrectionLevel: "M",
    type: "image/png",
    margin: 1,
    width: 256,
  });
}
