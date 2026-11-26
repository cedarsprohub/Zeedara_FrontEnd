import { adminRoleLabel } from "../../../components/admin/adminIdentity";

export const fullNameOf = (profile) => [profile.first_name, profile.last_name].filter(Boolean).join(" ");

export const initialsOf = (profile) =>
  (fullNameOf(profile) || profile.email || "?")
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase();

// "Super admin" rather than the raw role key.
export function roleOf(profile) {
  const label = adminRoleLabel(profile);
  return label.charAt(0).toUpperCase() + label.slice(1).replace(/_/g, " ");
}

const AVATAR_SIZE = 192;

// Centre-crops the picked image to a square and scales it to 192 × 192 PNG,
// so the upload is small and the photo always renders round without
// distortion.
export function squareAvatar(file) {
  return new Promise((resolve, reject) => {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      reject(new Error("Choose a JPG, PNG or WebP image."));
      return;
    }
    const url = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const side = Math.min(image.naturalWidth, image.naturalHeight);
      const canvas = document.createElement("canvas");
      canvas.width = AVATAR_SIZE;
      canvas.height = AVATAR_SIZE;
      canvas
        .getContext("2d")
        .drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
      URL.revokeObjectURL(url);
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("Couldn't read that image."))), "image/png");
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Couldn't read that image."));
    };
    image.src = url;
  });
}
