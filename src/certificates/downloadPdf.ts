import { certificateApi } from "../api/services";

/** The same PDF as in the letter. */
export const downloadPdf = async (saleId: string) => save(await certificateApi.pdf(saleId));

/** Of a gift from somebody else. */
export const downloadReceivedPdf = async (number: string) => save(await certificateApi.receivedPdf(number));

function save(pdf: Blob) {
  const url = URL.createObjectURL(pdf);
  const link = document.createElement("a");
  link.href = url;
  link.download = "certificate.pdf";
  document.body.append(link);
  link.click();
  link.remove();
  // Safari still reads it after the click.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
