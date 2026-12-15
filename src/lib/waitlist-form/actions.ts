"use server";

import { EMAIL_MAX_LENGTH } from "@/lib/email-shape";
import { joinWaitlist } from "@/lib/waitlist";
import type { WaitlistFormState } from "./types";

/**
 * The fields the public forms send, and the longest value each may carry.
 * The email is typed by a person; every other field is a short label the
 * page writes itself. A value longer than this did not come from the page.
 *
 * Nothing else is read from the request: no name, no note, no user agent and
 * no referrer. src/lib/waitlist.ts says why.
 */
const FIELD_MAX_LENGTH = 200;
const LABEL_FIELDS = [
  "useCase",
  "source",
  "campaign",
  "audience",
  "artifact",
  "touch",
  "path",
] as const;

const INVALID_EMAIL = "Enter a real email address.";
const NOT_SAVED =
  "We could not add you just now. Try again in a moment, or write to hello@signalstudio.ie.";

/**
 * What went wrong, for the log. A failed query's own message carries its
 * parameters, and those hold the address, so the log gets the cause (the
 * database's reason) and never the query.
 */
function describeFailure(err: unknown): string {
  if (!(err instanceof Error)) return "unknown failure";
  const cause = err.cause instanceof Error ? err.cause : null;
  if (cause) return `${cause.name}: ${cause.message}`;
  return err.message.startsWith("Failed query") ? err.name : `${err.name}: ${err.message}`;
}

function value(formData: FormData, key: string): string | null {
  const raw = formData.get(key);
  return typeof raw === "string" ? raw : null;
}

export async function joinWaitlistAction(
  _prevState: WaitlistFormState,
  formData: FormData,
): Promise<WaitlistFormState> {
  // The spam trap: a field no person sees or fills. A filled one is told it
  // worked and nothing is saved.
  const honeypot = value(formData, "company");
  if (honeypot) {
    return {
      status: "success",
      message: "You are on the list.",
    };
  }

  // Cheap checks before anything touches the database.
  const email = (value(formData, "email") ?? "").trim();
  if (!email || email.length > EMAIL_MAX_LENGTH) {
    return { status: "error", message: INVALID_EMAIL };
  }
  const labels = Object.fromEntries(
    LABEL_FIELDS.map((field) => [field, value(formData, field)]),
  ) as Record<(typeof LABEL_FIELDS)[number], string | null>;
  if (Object.values(labels).some((label) => (label?.length ?? 0) > FIELD_MAX_LENGTH)) {
    return { status: "error", message: NOT_SAVED };
  }

  try {
    await joinWaitlist({ email, ...labels });

    return {
      status: "success",
      message: "You are on the list. We will write when the next access window opens.",
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    // The only user-facing error is the email validation message. Anything
    // else (a DB that is not migrated yet, a network blip) is logged and
    // shown as a calm fallback, never a raw error string.
    const isValidation = message === INVALID_EMAIL;
    if (!isValidation) {
      console.error("[waitlist] join failed:", describeFailure(err));
    }
    return {
      status: "error",
      message: isValidation ? message : NOT_SAVED,
    };
  }
}
