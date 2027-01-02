/** Photos and answers from an inspection. They stay in this browser and are never sent anywhere. */

const open = () => new Promise<IDBDatabase>((ok, no) => {
  const r = indexedDB.open("blindspot-used", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("photos");
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
async function within<T>(mode: IDBTransactionMode, work: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((ok, no) => {
      const t = db.transaction("photos", mode), r = work(t.objectStore("photos"));
      t.oncomplete = () => ok(r.result);
      t.onerror = t.onabort = () => no(t.error);
    });
  } finally { db.close(); }
}
/** Opening the camera can make a phone throw the page away, so each photo is saved the moment it is taken. */
export const keep = (car: string, step: string, photos: Blob[]) => within("readwrite", (s) => s.put(photos, `${car}/${step}`));
export const kept = async (car: string, steps: string[]): Promise<Record<string, Blob[]>> =>
  Object.fromEntries((await Promise.all(steps.map(async (id) => [id, (await within("readonly", (s) => s.get(`${car}/${id}`))) as Blob[] | undefined] as const))).filter(([, b]) => b?.length)) as Record<string, Blob[]>;
export const forget = (car: string, steps: string[]) => Promise.all(steps.map((id) => within("readwrite", (s) => s.delete(`${car}/${id}`))));
/** A phone photo is several megabytes. This is plenty to read a date code from. */
export async function shrink(f: File): Promise<Blob> {
  try {
    const img = await createImageBitmap(f), k = Math.min(1, 1600 / Math.max(img.width, img.height));
    const c = document.createElement("canvas");
    c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise<Blob>((ok) => c.toBlob((b) => ok(b ?? f), "image/jpeg", 0.82));
  } catch { return f; }
}
