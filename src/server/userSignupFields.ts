import { defineUserSignupFields } from "wasp/server/auth";

export const userSignupFields = defineUserSignupFields({
  displayName: (data) => {
    if (typeof data.displayName !== "string") {
      throw new Error("Nama lengkap wajib diisi.");
    }

    const displayName = data.displayName.trim();
    if (displayName.length < 2 || displayName.length > 100) {
      throw new Error("Nama harus terdiri dari 2 sampai 100 karakter.");
    }

    return displayName;
  },
});
