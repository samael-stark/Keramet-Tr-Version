import { ref, uploadBytes, getDownloadURL } from "firebase/storage";
import { storage } from "@/lib/firebase";

export async function uploadImagesToStorage(files: File[]) {
  const urls: string[] = [];

  for (const file of files) {
    const ext = file.name.split(".").pop() || "jpg";
    const fileName = `${Date.now()}-${Math.random()
      .toString(16)
      .slice(2)}.${ext}`;

    const storageRef = ref(storage, `products/${fileName}`);
    // File names are unique, so a photo never changes: browsers may keep it
    // for a year instead of re-downloading it on every visit.
    await uploadBytes(storageRef, file, {
      cacheControl: "public, max-age=31536000, immutable",
      contentType: file.type || undefined,
    });

    const url = await getDownloadURL(storageRef);
    urls.push(url);
  }

  return urls;
}
