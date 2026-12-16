
const cloudinary = require("../config/cloudinary");

function uploadImage(file) {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: "reusehub/donations",
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve(result.secure_url);
      }
    );

    uploadStream.end(file.buffer);
  });
}

async function uploadDonationImages(files = []) {
  if (!files.length) {
    return [];
  }

  return Promise.all(files.map(uploadImage));
}

module.exports = {
  uploadDonationImages,
};
