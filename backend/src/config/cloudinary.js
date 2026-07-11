import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true
});

export const isCloudinaryConfigured = () =>
  Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

export const uploadBufferToCloudinary = (file, folderSuffix = "general") => {
  if (!file) return Promise.resolve(null);

  if (!isCloudinaryConfigured()) {
    return Promise.resolve({
      url: null,
      publicId: null,
      originalName: file.originalname,
      mimeType: file.mimetype,
      skipped: true,
      reason: "Cloudinary is not configured"
    });
  }

  const folder = `${process.env.CLOUDINARY_FOLDER || "sales-tracking"}/${folderSuffix}`;

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "auto",
        transformation: [{ quality: "auto:good" }, { fetch_format: "auto" }]
      },
      (error, result) => {
        if (error) return reject(error);
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
          bytes: result.bytes,
          format: result.format,
          originalName: file.originalname,
          mimeType: file.mimetype
        });
      }
    );

    stream.end(file.buffer);
  });
};

export { cloudinary };
