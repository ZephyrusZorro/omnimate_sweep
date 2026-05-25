import path from "path";

export const getExtension = (filename) => path.extname(filename);

export const sanitizeName = (name) => {
  return name
    .replace(/[^a-zA-Z0-9-_]/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
};

export const makeSequence = (index) => {
  return String(index + 1).padStart(3, "0");
};
