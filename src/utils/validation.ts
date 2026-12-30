export interface ValidationResult {
  valid: boolean;
  message?: string;
}

export function validateQuery(raw: string): ValidationResult {
  const val = raw.trim();
  if (!val) {
    return { valid: false, message: "Search query is required (e.g. laptop, wireless mouse)." };
  }
  if (/^(https?:\/\/|www\.)/i.test(val) || val.includes("://")) {
    return { valid: false, message: "URLs are not allowed. Enter a keyword prefix instead." };
  }
  if (val.length > 120) {
    return { valid: false, message: "Query must be 120 characters or fewer." };
  }
  return { valid: true };
}

export function validateEndpointUrl(raw: string): ValidationResult {
  const val = raw.trim();
  if (!val) {
    return { valid: false, message: "Endpoint URL is required." };
  }
  if (val.startsWith("/")) {
    if (val.startsWith("//")) {
      return { valid: false, message: "Protocol-relative URLs are not allowed." };
    }
    return { valid: true };
  }
  try {
    const parsed = new URL(val);
    if (parsed.protocol !== "https:") {
      return { valid: false, message: "External endpoint URLs must use HTTPS." };
    }
    return { valid: true };
  } catch {
    return { valid: false, message: "Enter a valid HTTPS URL or relative proxy path." };
  }
}

export function isSafeHttpUrl(raw?: string): boolean {
  if (!raw) return false;
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}
