/**
 * The one sentence that says what Signal Studio is, wherever a machine reads
 * it: the meta description, the share-card description, the structured data
 * and the install manifest. Search results, link previews and the page then
 * describe the same product.
 *
 * It names what the product keeps, who it is for, and the one thing a visitor
 * can do today. Change it here and nowhere else.
 */
import { isPreLaunch } from "./launch";

export const SITE_DESCRIPTION =
  `Signal Studio keeps the work of every wedding in one place, in plain English, and gives each couple a private plan of their own. For wedding venues. ${isPreLaunch() ? "Join the waitlist." : "Create an account."}`;
