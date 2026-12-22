import assert from "node:assert/strict";
import test from "node:test";

import {
  COMMERCIAL_TERMS,
  formatEuroCents,
  getConsumerPricingPresentation,
  requireVerifiedAmount,
} from "./commercial-terms";
import {
  VENUE_EDITION_ANNUAL_PRICE_CENTS,
  VENUE_EDITION_COUPLE_ACCESS_DAYS,
  VENUE_EDITION_COUPLE_ACCESS_MONTHS,
  VENUE_EDITION_FOUNDING_ANNUAL_PRICE_CENTS,
} from "./venue-edition";

test("exports only verified consumer prices as usable amounts", () => {
  assert.equal(formatEuroCents(requireVerifiedAmount("student")), "€9.99");
  assert.equal(formatEuroCents(requireVerifiedAmount("pro")), "€12");
  assert.equal(formatEuroCents(requireVerifiedAmount("event")), "€89");
  assert.equal(formatEuroCents(requireVerifiedAmount("venue")), "€125");
  assert.equal(COMMERCIAL_TERMS.plans.venue.monthlyTerm, "month_to_month");
  assert.equal(
    COMMERCIAL_TERMS.plans.venue.annualAmountCents,
    VENUE_EDITION_ANNUAL_PRICE_CENTS,
  );
  assert.equal(
    COMMERCIAL_TERMS.plans.venue.coupleAccessMonths,
    VENUE_EDITION_COUPLE_ACCESS_MONTHS,
  );
  assert.equal(
    COMMERCIAL_TERMS.plans.venue.operationalAccessDays,
    VENUE_EDITION_COUPLE_ACCESS_DAYS,
  );
});

test("encodes the founder-ratified commercial policy pack", () => {
  assert.equal(COMMERCIAL_TERMS.plans.pro.annualAmountCents, 12000);
  assert.equal(COMMERCIAL_TERMS.plans.pro.workspaceLimitBasis, "unlimited");
  assert.equal(COMMERCIAL_TERMS.plans.student.workspaceLimit, 3);
  assert.equal(COMMERCIAL_TERMS.plans.event.postWindow, "read_only");
  assert.equal(COMMERCIAL_TERMS.plans.event.refundAccess, "revoked");
  assert.equal(COMMERCIAL_TERMS.schools.availability, "manual_quote_pilot");
  assert.equal(COMMERCIAL_TERMS.trialPolicy.openPaidFeatureTrial, false);
  assert.equal(COMMERCIAL_TERMS.broadLaunchDate, null);
  assert.equal(COMMERCIAL_TERMS.broadLaunchPolicy, "manual_go_no_go_only");
  assert.deepEqual(COMMERCIAL_TERMS.unresolved, []);
});

test("presents public consumer terms without converting cadence into permanence", () => {
  const pricing = getConsumerPricingPresentation();
  assert.equal(pricing.plans.free.access, "No recurring charge");
  assert.equal(pricing.plans.pro.editingGuestLimit, "See terms before purchase");
  assert.equal(pricing.plans.event.editingGuestLimit, "See terms before purchase");
  assert.equal(pricing.vatStatement, "All prices are shown excluding VAT at 23%.");
  assert.doesNotMatch(JSON.stringify(pricing), /forever|does not expire|lifetime/i);
});

/**
 * The Founding 25 (venue-edition-founding-25-2026-08-03, VEF-2026 D-009/D-020/
 * D-021). v1 encoded a 15-venue cohort with no founding rate and an unresolved
 * allowance, which is the state that let a live page publish one number while
 * the decision record held another.
 */
test("encodes the ratified Founding 25 position", () => {
  const venue = COMMERCIAL_TERMS.plans.venue;

  assert.equal(venue.founding.cohortSize, 25);
  assert.equal(venue.founding.annualAmountCents, 100000);
  assert.equal(
    venue.founding.annualAmountCents,
    VENUE_EDITION_FOUNDING_ANNUAL_PRICE_CENTS,
  );
  assert.equal(formatEuroCents(venue.founding.annualAmountCents), "€1,000");
  assert.equal(venue.founding.numberAssignedOn, "payment");
  assert.equal(venue.founding.placeHoldDays, 14);
  assert.equal(venue.founding.outreachCohortSize, 25);
  assert.equal(venue.founding.lockCondition, "continuous_renewal_without_lapse");
  assert.equal(venue.founding.lockFollows, "property");
  assert.equal(venue.founding.lockTransfersToNewProperties, false);
});

/**
 * D-001 point 16 and R-008. The same trap already caught this price lock once:
 * "for life" reached shipped copy while the canonical decision never said it.
 */
test("refuses permanence wording anywhere in the contract", () => {
  const serialised = JSON.stringify(COMMERCIAL_TERMS).toLowerCase();
  for (const banned of ["for life", "forever", "in perpetuity", "lifetime"]) {
    const inForbiddenList = COMMERCIAL_TERMS.plans.venue.founding.forbiddenWording
      .map((w) => w.toLowerCase())
      .includes(banned);
    assert.ok(
      inForbiddenList,
      `"${banned}" must be listed as forbidden wording`,
    );
    // "forever" is the Free plan's cadence value, not a Venue Edition promise.
    const occurrences = serialised.split(banned).length - 1;
    const allowed = banned === "forever" ? 2 : 1; // the ban list entry, plus Free's cadence
    assert.ok(
      occurrences <= allowed,
      `"${banned}" appears ${occurrences} times in the commercial contract`,
    );
  }
});

/**
 * The founder's call of 16 December 2026 supersedes D-020: 80 couple
 * workspaces a year, then EUR 5 for each extra couple. Going over is charged,
 * never blocked.
 */
test("states the allowance as 80 couples a year plus EUR 5 each", () => {
  const venue = COMMERCIAL_TERMS.plans.venue;
  assert.equal(venue.activationAllowance, 80);
  assert.equal(venue.activationAllowanceCadence, "year");
  assert.equal(venue.extraActivationAmountCents, 500);
  assert.equal(formatEuroCents(venue.extraActivationAmountCents), "€5");
  assert.equal(
    COMMERCIAL_TERMS.plans.venue.fairUseBehaviour,
    "notify_never_block",
  );
  assert.equal(
    COMMERCIAL_TERMS.plans.venue.redeemedWorkspaceSurvivesLicenceEnd,
    true,
  );
  assert.equal(
    COMMERCIAL_TERMS.unresolved.length,
    0,
    "the ratified contract must not retain unresolved commercial choices",
  );
});

/**
 * Every published price is before VAT, matching the site and the invoices.
 * Whether Signal Studio is an accountable person still waits on Revenue.
 */
test("states pricing as excluding VAT and keeps the Revenue caveat", () => {
  assert.equal(COMMERCIAL_TERMS.vat.basis, "exclusive");
  assert.equal(COMMERCIAL_TERMS.plans.venue.priceBasis, "vat_exclusive");
  assert.equal(COMMERCIAL_TERMS.vat.publicStatement, "excluding VAT at 23%");
  assert.equal(COMMERCIAL_TERMS.vat.accountablePersonStatus, "unconfirmed");
  assert.match(COMMERCIAL_TERMS.vat.note, /pending a written Revenue reply/);
});

/** D-010 + D-022. 548 days is the floor, not the answer. */
test("carries the couple access grace rule, not just the floor", () => {
  assert.equal(COMMERCIAL_TERMS.plans.venue.operationalAccessDays, 548);
  assert.equal(COMMERCIAL_TERMS.plans.venue.weddingGraceDays, 90);
  assert.equal(
    COMMERCIAL_TERMS.plans.venue.coupleAccessRule,
    "max(redeemedAt + 548 days, weddingDate + 90 days)",
  );
});
