// Enquiry validation, shared by the form (instant feedback) and the API
// route (the real check). Returns { field: errorKey } for each problem.
import { enquiry } from "@/data/content";

export const ENQUIRY_LIMITS = { name: 120, email: 200, company: 160, message: 4000, minMessage: 10 };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateEnquiry(v) {
  const errors = {};
  const name = (v.name || "").trim();
  const email = (v.email || "").trim();
  const message = (v.message || "").trim();
  if (!name || name.length > ENQUIRY_LIMITS.name) errors.name = true;
  if (!EMAIL.test(email) || email.length > ENQUIRY_LIMITS.email) errors.email = true;
  if ((v.company || "").length > ENQUIRY_LIMITS.company) errors.company = true;
  if (!enquiry.form.types.includes(v.type)) errors.type = true;
  if (message.length < ENQUIRY_LIMITS.minMessage || message.length > ENQUIRY_LIMITS.message) errors.message = true;
  return errors;
}
