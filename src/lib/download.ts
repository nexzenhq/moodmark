/** Today's date as `YYYY_MM_DD`, for export file names. */
export const fileDateStamp = (now = new Date()) => {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const date = String(now.getDate()).padStart(2, "0");
  return `${year}_${month}_${date}`;
};

/**
 * Saves JSON text as a download. Takes parts so a large export never has to
 * be joined into one string.
 */
export const downloadJson = (filename: string, parts: BlobPart[]): void => {
  const blob = new Blob(parts, { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  // Revoked on the next task: some browsers start the download after click().
  setTimeout(() => URL.revokeObjectURL(url), 0);
};
