import { Camera, CameraResultType, CameraSource } from "@capacitor/camera";
import { isNativeApp } from "./platform.js";

const extensionFromType = (mimeType = "image/jpeg") => {
  if (mimeType.includes("png")) return "png";
  if (mimeType.includes("webp")) return "webp";
  if (mimeType.includes("heic")) return "heic";
  return "jpg";
};

export const captureImageFile = async (name = "capture") => {
  if (!isNativeApp()) return null;

  const photo = await Camera.getPhoto({
    quality: 82,
    allowEditing: false,
    resultType: CameraResultType.Uri,
    source: CameraSource.Camera,
    correctOrientation: true,
    saveToGallery: false,
    promptLabelPhoto: "Take Photo",
    promptLabelPicture: "Take Photo"
  });

  if (!photo.webPath) return null;

  const response = await fetch(photo.webPath);
  const blob = await response.blob();
  const extension = extensionFromType(blob.type);
  return new File([blob], `${name}-${Date.now()}.${extension}`, {
    type: blob.type || "image/jpeg"
  });
};
