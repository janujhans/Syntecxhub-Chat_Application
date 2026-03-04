const uploadMedia = async (fileData, folder = "chat_media") => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET;

  if (!cloudName || !uploadPreset) {
    throw new Error("Cloudinary config missing: set CLOUDINARY_CLOUD_NAME and CLOUDINARY_UPLOAD_PRESET");
  }

  const formData = new FormData();
  formData.append("file", fileData);
  formData.append("upload_preset", uploadPreset);
  formData.append("folder", folder);
  formData.append("resource_type", "auto");

  const response = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/auto/upload`, {
    method: "POST",
    body: formData,
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data?.error?.message || "Failed to upload media");
  }

  return {
    url: data.secure_url,
    originalFilename: data.original_filename || "",
    format: data.format || "",
    resourceType: data.resource_type || "",
  };
};

export default uploadMedia;
