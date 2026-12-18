# Navaar · visual tour

[README](../README.md) · [Features](FEATURES.md) · [All capture details](screenshots.json)

71 browser captures, including 43 phone layouts. Each image is an original PNG from a running app in Chromium. Signed-in views use in-memory fictional records, not real accounts. No screens were drawn or generated as illustrations. Phone views use touch and a mobile viewport, not a physical device.

## Follow a changed session

Open Plan and read the high-priority notice about Studio B. In Today, compare the required opening session with the workshop under chosen activities. Open the bell to find the announcement and the opt-in control. The host screen contains a typed example, not a delivery receipt.

<p align="center">
  <a href="assets/features/phone-plan-wide.png"><img src="assets/features/phone-plan-wide.png" width="246" alt="See the date, unread count and important notices"></a>
  <a href="assets/features/today-en.png"><img src="assets/features/today-en.png" width="246" alt="Find the room and time of a saved workshop"></a>
  <a href="assets/features/notifications-ar.png"><img src="assets/features/notifications-ar.png" width="246" alt="Find the same opt-in and inbox in Arabic"></a>
</p>

## Try the waitlist

In the host example, open **Live lists → Printing on fabric**. Two people have a seat and one is waiting. In a fresh attendee example, open the same session on day one and join the waitlist. The new attendee is number two in the queue. Select Woodblock lab at the same time, decline the switch, then try again and confirm it. Check your choice before cancelling. These interactions are local; the separate host tab does not receive the changes.

<p align="center">
  <a href="assets/features/phone-admin-queue.png"><img src="assets/features/phone-admin-queue.png" width="246" alt="Select Printing on fabric in Live lists — initial host view before the local join"></a>
  <a href="assets/features/waitlist.png"><img src="assets/features/waitlist.png" width="246" alt="Open Printing on fabric when all seats are taken"></a>
  <a href="assets/features/phone-tracks.png"><img src="assets/features/phone-tracks.png" width="246" alt="Join the local waitlist and see your position, not a confirmed seat"></a>
</p>

The [notification guide](NOTIFICATIONS.md) separates announcements, personal tests, timed reminders and email.

## Reproduce a view

Use Node.js 22. From the project root, run:

```sh
npm ci
npm run fixtures
```

Open the **local preview** links below while the server is running. The [capture list](screenshots.json) records each entry path, role, language, CSS viewport, pixel dimensions and SHA-256 of the original PNG. Use the language switch where available. For phone views, choose a mobile viewport in DevTools, usually 390 × 844. Long pages may include the entire scroll area. Text wrapping, times and rendering can vary by browser. The hashes identify the files in this repository, not a guarantee of identical future renders.

The example uses a fixed event clock. The countdown link sets `now` before the event. Switch days and expand the named activity to reach the illustrated state.

For **built app** entries use `npm run build` followed by `npx vite preview --host 127.0.0.1`, then open the listed route on the printed origin. Use a separate configured environment, never live secrets or private records in a demo. For **SSO preview**, use the regular dev server with `VITE_AUTH_PROVIDERS=google,azure,custom:acme:Acme SSO` in the local environment. The [authentication guide](AUTHENTICATION.md) explains provider setup. Seeing a button does not establish a successful sign-in.

## Screen index

Select a caption to open the full-resolution image. Local preview links load the starting route; use the described controls to reach a tab or dialog.

## Planning a day

- [See the date, unread count and important notices](assets/features/phone-plan-wide.png) — guest · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fhome&role=guest&lang=en)
- [Scroll to the host’s dress note and day details](assets/features/phone-plan-alerts.png) — guest · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fhome&role=guest&lang=en)
- [Separate required and chosen sessions in Arabic](assets/features/today-ar.png) — guest · AR · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Ftoday&role=guest&lang=ar)
- [Find the room and time of a saved workshop](assets/features/today-en.png) — guest · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Ftoday&role=guest&lang=en)
- [Switch to Full day to include sessions outside your agenda](assets/features/phone-programme-all.png) — guest · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fhome&role=guest&lang=en)
- [Review the programme across all days](assets/features/journey-en.png) — guest · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fjourney&role=guest&lang=en)
- [Open Attendance QR at the session door — sample code only](assets/features/qr-checkin.png) — guest · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fhome&role=guest&lang=en)
- [Before opening day, check the countdown](assets/features/plan-before.png) — guest · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fhome&role=guest&lang=en&now=2027-09-08T10:00:00Z)
- [Read the full Plan page in Arabic](assets/features/plan-ar.png) — guest · AR · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fhome&role=guest&lang=ar)
- [Scroll through the complete personal plan](assets/features/plan-en.png) — guest · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fhome&role=guest&lang=en)

## Booking a session

- [Browse the programme at narrow phone width](assets/features/schedule-mobile.png) — guest · EN · 360 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fschedule&role=guest&lang=en)
- [Explore a day and its filters in Arabic](assets/features/schedule-program-ar.png) — guest · AR · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fschedule&role=guest&lang=ar)
- [Expand Print your first zine to see interest and booking controls](assets/features/phone-seating.png) — guest · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fschedule&role=guest&lang=en)
- [Open Printing on fabric when all seats are taken](assets/features/waitlist.png) — guest · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fschedule&role=guest&lang=en)
- [Join the local waitlist and see your position, not a confirmed seat](assets/features/phone-tracks.png) — guest · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fschedule&role=guest&lang=en)
- [Select Printing on fabric in Live lists — initial host view before the local join](assets/features/phone-admin-queue.png) — admin · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fadmin%2Flive-lists&role=admin&lang=en)
- [Expand Group hours for dedicated time slots](assets/features/phone-group-hours.png) — guest · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fschedule&role=guest&lang=en)
- [Browse team and individual competitions](assets/features/phone-tournaments.png) — guest · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fschedule%3Ftab%3Dtournaments&role=guest&lang=en)

## Push and inbox

- [Allow push notifications and read previous announcements](assets/features/notifications-en.png) — guest · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fnotifications&role=guest&lang=en)
- [Find the same opt-in and inbox in Arabic](assets/features/notifications-ar.png) — guest · AR · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fnotifications&role=guest&lang=ar)
- [Draft a bilingual update with high priority — unsent](assets/features/phone-admin-notifications-en.png) — admin · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fadmin%2Fnotifications&role=admin&lang=en)

## At the venue

- [Open Directory for event services and support](assets/features/directory.png) — guest · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fmore&role=guest&lang=en)
- [Look up an assigned table, zone and location](assets/features/room-reveal-en.png) — guest · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Froom&role=guest&lang=en)
- [Choose a day for food and reservations](assets/features/restaurants-ar.png) — guest · AR · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Frestaurants&role=guest&lang=ar)
- [Check personal travel details and assigned passes](assets/features/tickets-ar.png) — guest · AR · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Ftickets&role=guest&lang=ar)
- [Browse the attendee directory in Arabic](assets/features/people.png) — guest · AR · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fpeers&role=guest&lang=ar)
- [Review available services and perks](assets/features/benefits.png) — guest · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fbenefits&role=guest&lang=en)
- [Find the support team](assets/features/help.png) — guest · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fsupport&role=guest&lang=en)
- [Open shared photos before the first upload](assets/features/shared-gallery.png) — guest · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fmemories&role=guest&lang=en)

## Sign in on a phone

- [Check the event dates before signing in](assets/features/phone-splash-en.png) — signed out · EN · 390 px · built app `/`
- [Open the event in Arabic](assets/features/splash-ar.png) — signed out · AR · 390 px · built app `/`
- [Sign in by email](assets/features/phone-login-en.png) — signed out · EN · 390 px · built app `/login`
- [Arabic sign-in form](assets/features/login-ar.png) — signed out · AR · 390 px · built app `/login`
- [See the configured provider buttons](assets/features/phone-sso-login-en.png) — signed out · EN · 390 px · SSO preview `/login`
- [Choose a provider in Arabic](assets/features/sso-login-ar.png) — signed out · AR · 390 px · SSO preview `/login`
- [Compare the sign-in options on a narrow phone](assets/features/sso-login-mobile-ar.png) — signed out · AR · 360 px · SSO preview `/login`
- [Request the host desk as an attendee and return to Plan — navigation check only](assets/features/admin-guard-guest.png) — guest · EN · 412 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fadmin&role=guest&lang=en)

## Running the event

- [Check the host overview on a phone](assets/features/phone-admin-dashboard-en.png) — admin · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fadmin&role=admin&lang=en)
- [Open attendance for a session before scanning](assets/features/phone-admin-attendance.png) — admin · EN · 390 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fadmin%2Fattendance&role=admin&lang=en)
- [Prepare the day from the full host desk](assets/features/admin-dashboard-en.png) — admin · EN · 1440 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fadmin&role=admin&lang=en)
- [Edit the bilingual programme from the Arabic desk](assets/features/admin-schedule-ar.png) — admin · AR · 1440 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fadmin%2Fschedule&role=admin&lang=ar)
- [Read the confirmed list and waiting list before the demo join](assets/features/admin-queue.png) — admin · EN · 1260 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fadmin%2Flive-lists&role=admin&lang=en)
- [Select another activity in Live lists](assets/features/admin-live-lists-en.png) — admin · EN · 1440 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fadmin%2Flive-lists&role=admin&lang=en)
- [Review invited attendees](assets/features/admin-guests.png) — admin · EN · 1400 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fadmin%2Fguests&role=admin&lang=en)
- [Find activated profiles](assets/features/admin-profiles.png) — admin · EN · 1400 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fadmin%2Fprofiles&role=admin&lang=en)
- [Compare the roster count with check-ins](assets/features/admin-attendance.png) — admin · EN · 1400 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fadmin%2Fattendance&role=admin&lang=en)
- [Check the bilingual draft and previous updates — unsent](assets/features/admin-notifications-en.png) — admin · EN · 1440 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fadmin%2Fnotifications&role=admin&lang=en)
- [Review assigned and excluded spaces in Arabic](assets/features/admin-rooms-ar.png) — admin · AR · 1440 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fadmin%2Frooms&role=admin&lang=ar)
- [Check day-specific venue notes](assets/features/admin-dress-code.png) — admin · EN · 1400 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fadmin%2Fdress-code&role=admin&lang=en)
- [Manage dining capacity and bookings by night](assets/features/admin-restaurants.png) — admin · EN · 1400 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fadmin%2Frestaurants&role=admin&lang=en)
- [Manage dedicated group times](assets/features/admin-group-hours.png) — admin · EN · 1400 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fadmin%2Fgroup-hours&role=admin&lang=en)
- [Check which attendees have assigned documents](assets/features/admin-flight-tickets.png) — admin · EN · 1400 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fadmin%2Fflight-tickets&role=admin&lang=en)
- [Manage competitions and registrations](assets/features/admin-tournaments.png) — admin · EN · 1400 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fadmin%2Ftournaments&role=admin&lang=en)
- [Choose a feedback category before ratings arrive](assets/features/admin-ratings.png) — admin · EN · 1400 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fadmin%2Fratings&role=admin&lang=en)

## Larger views

- [Read the complete personal plan on desktop](assets/features/plan-wide.png) — guest · EN · 1400 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fhome&role=guest&lang=en)
- [Review notices and day notes together](assets/features/plan-alerts.png) — guest · EN · 1240 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fhome&role=guest&lang=en)
- [Compare the full timetable with saved sessions](assets/features/programme-all.png) — guest · EN · 1270 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fhome&role=guest&lang=en)
- [Open a programme item for details and actions](assets/features/explore.png) — guest · EN · 1350 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fschedule&role=guest&lang=en)
- [Review seat availability and interest choices](assets/features/seating.png) — guest · EN · 1300 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fschedule&role=guest&lang=en)
- [Compare same-time tracks, one of them full](assets/features/tracks.png) — guest · EN · 1280 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fschedule&role=guest&lang=en)
- [Review group times alongside the programme](assets/features/group-hours.png) — guest · EN · 1150 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fschedule&role=guest&lang=en)
- [Check upcoming solo and team competitions](assets/features/tournaments.png) — guest · EN · 1200 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fschedule%3Ftab%3Dtournaments&role=guest&lang=en)
- [Review push permission controls on desktop](assets/features/push-settings.png) — guest · EN · 1120 px · [local preview](http://127.0.0.1:4721/fixtures.html?at=%2Fnotifications&role=guest&lang=en)
- [Read the event introduction](assets/features/splash-en.png) — signed out · EN · 1350 px · built app `/`
- [Sign in without configured SSO](assets/features/login-en.png) — signed out · EN · 1350 px · built app `/login`
- [Compare optional sign-in providers](assets/features/sso-login-desktop-en.png) — signed out · EN · 1320 px · SSO preview `/login`
- [Review SSO at a wider viewport](assets/features/sso-login-en.png) — signed out · EN · 1350 px · SSO preview `/login`

## Sign-in configurations

These extra views use the **built app**, not the sample identity. Open `/login` after each separate build. Compare [the configuration recipes](AUTHENTICATION.md#compare-sign-in-modes) with the `configuration` field in [screenshots.json](screenshots.json). Provider buttons were rendered locally; no identity provider was contacted.

- [Google, Microsoft and Okta next to email sign-in](assets/features/sso-mixed-en-390.png) · EN · 390 px
- [Microsoft as the only sign-in button](assets/features/sso-only-en-390.png) · EN · 390 px
- [Google, Microsoft and Okta next to email sign-in · narrow layout](assets/features/sso-mixed-ar-360.png) · AR · 360 px
- [Microsoft as the only sign-in button · narrow layout](assets/features/sso-only-ar-360.png) · AR · 360 px
