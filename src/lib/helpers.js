// All the helper functions should must be there.
// The functions that you're using multiple times must be there.
// e.g. formatDateToMMDDYYYY, formatEpochToMMDDYYYY, etc.

export const normalizePhoneDigits = (input) => {
  if (!input || typeof input !== "string") return "";
  let cleaned = input.replace(/\D/g, "");
  // If 11 digits starting with 1 (US country code), strip the leading 1
  if (cleaned.length === 11 && cleaned.startsWith("1")) {
    cleaned = cleaned.slice(1);
  } else if (cleaned.length > 11 && cleaned.startsWith("1")) {
    cleaned = cleaned.slice(1, 11);
  } else if (cleaned.length > 10) {
    cleaned = cleaned.slice(0, 10);
  }
  return cleaned;
};

export const phoneFormatter = (input) => {
  if (typeof input !== "string") {
    return "";
  }

  const cleaned = normalizePhoneDigits(input);

  if (cleaned.length > 6) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(
      6,
      10
    )}`;
  } else if (cleaned.length > 3) {
    return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3)}`;
  } else if (cleaned.length > 0) {
    return `(${cleaned}`;
  }

  return cleaned;
};

// Add this utility function
export const phoneToE164 = (formattedPhone, countryCode = "+1") => {
  if (!formattedPhone || typeof formattedPhone !== "string") {
    return "";
  }
  const digits = normalizePhoneDigits(formattedPhone);
  if (!digits) return "";
  return `${countryCode}${digits}`;
};

export const SMS_PHONE_MIN_DIGITS = 8;
export const SMS_PHONE_MAX_DIGITS = 15;
const E164_REGEX = /^\+[1-9]\d{7,14}$/;

export const sanitizeSmsPhoneInput = (value = "") => {
  const str = String(value).trim();
  if (!str) return "";
  const digits = str.replace(/\D/g, "").slice(0, SMS_PHONE_MAX_DIGITS);
  if (!digits && str.startsWith("+")) return "+";
  return digits ? `+${digits}` : "";
};

export const validateSmsPhone = (value = "") => {
  const cleaned = String(value).replace(/[\s\-().]/g, "");
  if (!cleaned) {
    return { valid: false, normalized: "", error: "Phone number is required." };
  }
  if (!cleaned.startsWith("+")) {
    return {
      valid: false,
      normalized: "",
      error: "Phone number must be in E.164 format starting with + (e.g. +14155552671).",
    };
  }
  if (!E164_REGEX.test(cleaned)) {
    return {
      valid: false,
      normalized: "",
      error: `Enter a valid E.164 phone number (+ followed by ${SMS_PHONE_MIN_DIGITS}–${SMS_PHONE_MAX_DIGITS} digits, e.g. +14155552671).`,
    };
  }
  return { valid: true, normalized: cleaned, error: "" };
};
