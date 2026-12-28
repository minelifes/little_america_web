import { certificateApi } from "../api/services";

/** The same PDF as in the letter. */
export async function downloadPdf(saleId: string) {
  const url = URL.createObjectURL(await certificateApi.pdf(saleId));
  const link = document.createElement("a");
  link.href = url;
  link.download = "certificate.pdf";
  document.body.append(link);
  link.click();
  link.remove();
  // Safari still reads it after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
