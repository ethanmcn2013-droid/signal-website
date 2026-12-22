---
id: venue-console-issuance-authority
title: Letting venue staff issue plans widens who can create paid access.
category: Product
likelihood: Medium
impact: High
status: Monitoring
owner: Ethan
reviewDate: 2027-02-01
---

## Mitigation

Until now a plan could only be created by a named operator holding a service
secret. With the venue console, a signed-in venue coordinator can create one.
That is the point of the console, and it is also a wider door.

What holds it, as decided in ADR-009:

- The venue is resolved on the server from the session, never from anything
  the browser sends. Another venue's ids return not found, and a test proves
  it.
- Only an owner or coordinator can issue or withdraw. Removed staff lose
  access on their next request.
- The existing issuance switch still stops all issuance, the console included.
  The console has its own switch, off in production.
- At most 25 plans per request, a per-venue rate limit against abuse, and a
  request key so a retry never makes a second plan.
- Every issue, send, withdrawal and staff change is written to an append-only
  record in the same transaction, with who and when. Owners can read it. A
  Signal Studio support visit is written there too.
- A venue cannot withdraw a plan a couple has started, and cannot see inside
  any plan.

## Notes

Open until the tenant-isolation, payload-allowlist, role and last-owner tests
pass and the scripted rehearsal has run on isolated databases. The service
route itself is unchanged and no session can reach it.

Two connected questions are the founder's: whether he approves each venue
before it can issue, and what a venue may do while payment is due or after it
cancels.
