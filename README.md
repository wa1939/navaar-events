<p align="center">
  <img src="docs/branding/masthead.svg" width="100%" alt="Navaar · Event planner">
</p>

<p align="center">
  <strong>An event programme that fits in your pocket.</strong><br>
  <span dir="rtl">خطّط ليومك، واحجز مقعدك، واعرف ما تغيّر قبل أن تصل.</span>
</p>

<p align="center">
  <a href="#features"><img src="docs/branding/badge-app.svg" height="24" alt="app: PWA"></a>
  <a href="README.ar.md"><img src="docs/branding/badge-ui.svg" height="24" alt="ui: AR + EN"></a>
  <a href="docs/ARCHITECTURE.md"><img src="docs/branding/badge-stack.svg" height="24" alt="stack: React 18"></a>
  <a href="#single-sign-on"><img src="docs/branding/badge-auth.svg" height="24" alt="auth: Supabase"></a>
  <a href="LICENSE"><img src="docs/branding/badge-code.svg" height="24" alt="code: MIT"></a>
</p>

<p align="center"><a href="#quick-start">Try Navaar</a> · <a href="#features">Features</a> · <a href="#push-notifications">Web Push</a> · <a href="#screenshots">Screenshots</a> · <a href="#single-sign-on">SSO</a> · <a href="#self-hosting">Self-host</a> · <a href="README.ar.md">العربية</a></p>

**Navaar** turns one event’s schedule into a personal plan for every attendee. Hosts publish the programme, set capacity, check people in and announce changes. Attendees choose sessions and carry their passes, bookings and notices in an installable Arabic and English web app.

<p align="center">
  <a href="docs/assets/features/phone-plan-wide.png"><img src="docs/assets/features/phone-plan-wide.png" alt="See the date, unread count and important notices" width="248"></a>&ensp;
  <a href="docs/assets/features/phone-seating.png"><img src="docs/assets/features/phone-seating.png" alt="Expand Print your first zine to see interest and booking controls" width="248"></a>&ensp;
  <a href="docs/assets/features/today-ar.png"><img src="docs/assets/features/today-ar.png" alt="Separate required and chosen sessions in Arabic" width="248"></a>
</p>
<p align="center"><sub><b>1</b> See what changed &nbsp; · &nbsp; <b>2</b> Check seats before booking &nbsp; · &nbsp; <b>3</b> Read your day in Arabic</sub></p>

*Welcome to Paper & Ink, a fictional print festival. These are real browser captures of Navaar at phone widths. Select any image to open the original.*

## Quick start

**Explore the festival without creating an account.** Use Node.js 22 and npm.

```sh
git clone https://github.com/wa1939/navaar-events.git
cd navaar-events
npm ci
npm run fixtures
```

[Open your plan](http://127.0.0.1:4721/fixtures.html?at=/home&role=guest&lang=en) · [استكشف البرنامج](http://127.0.0.1:4721/fixtures.html?at=/schedule&role=guest&lang=ar) · [Open the host desk](http://127.0.0.1:4721/fixtures.html?at=/admin&role=admin&lang=en)

Choose **Full day** to see everything on Friday, then **My agenda** to see your own selections. Open **Today** and find *Print your first zine* in Studio B. The [local preview](src/fixtures/README.md) uses a fixed event clock and resets its sample records on reload.

## Push notifications

**The workshop moved. Who will know?** A host writes the update once in Arabic and English. Everyone with access can read it in the inbox. Attendees who opt in can also receive a device notification.

<p align="center">
  <a href="docs/assets/features/notifications-en.png"><img src="docs/assets/features/notifications-en.png" alt="Allow push notifications and read previous announcements" width="248"></a>&ensp;
  <a href="docs/assets/features/phone-admin-notifications-en.png"><img src="docs/assets/features/phone-admin-notifications-en.png" alt="Draft a bilingual update with high priority — unsent" width="248"></a>&ensp;
  <a href="docs/assets/features/notifications-ar.png"><img src="docs/assets/features/notifications-ar.png" alt="Find the same opt-in and inbox in Arabic" width="248"></a>
</p>
<p align="center"><sub><b>1</b> Allow notifications &nbsp; · &nbsp; <b>2</b> Draft a room change as host &nbsp; · &nbsp; <b>3</b> Read the Arabic inbox</sub></p>

| What you want to do | Where to do it |
| --- | --- |
| **Enable push on a phone** | Open the bell on Plan → **Allow notifications**. On iOS or iPadOS 16.4+, install from Safari with **Add to Home Screen** and open the installed app first. |
| **Test only your account** | After subscribing, choose **Send test notification** in your personal inbox. It targets your own subscriptions. |
| **Announce a change** | Host desk → Notifications → **Send to All**. This is a broadcast. An unread alert or high-priority notice also appears on Plan. |
| **Remind people before a session** | A separate scheduled job checks for starts in 15 minutes. Required sessions target activated attendees. Other sessions target people marked Going or registered. |

An edit to the schedule alone does not send a broadcast. The screenshot shows an unsent draft. A simulated service-worker event checks notification handling and tap navigation, not delivery to a phone.

**[Set up Web Push](docs/NOTIFICATIONS.md#configure-the-delivery-path)** · [Troubleshoot delivery](docs/NOTIFICATIONS.md#if-something-is-missing) · [How reminders work](docs/NOTIFICATIONS.md#timed-session-reminders)

## Features

### A saved session is not a confirmed seat

<p align="center">
  <a href="docs/assets/features/phone-admin-queue.png"><img src="docs/assets/features/phone-admin-queue.png" alt="Select Printing on fabric in Live lists — initial host view before the local join" width="248"></a>&ensp;
  <a href="docs/assets/features/waitlist.png"><img src="docs/assets/features/waitlist.png" alt="Open Printing on fabric when all seats are taken" width="248"></a>&ensp;
  <a href="docs/assets/features/phone-tracks.png"><img src="docs/assets/features/phone-tracks.png" alt="Join the local waitlist and see your position, not a confirmed seat" width="248"></a>
</p>
<p align="center"><sub><b>1</b> Two seats, one person waiting &nbsp; · &nbsp; <b>2</b> Open the full workshop &nbsp; · &nbsp; <b>3</b> Join as number two in line</sub></p>

*Printing on fabric* has two seats. Both are taken. An attendee can still mark interest, then choose **Join waitlist**. The attendee is now second in line, not in seat two. The host and attendee previews start from separate copies of the same records.

- **Explore:** filter by day, venue or category. Mark Going, Interested, Planning or Not going. Use the booking action when a place is required.
- **Parallel tracks:** choose a reserved session, review the confirmation before switching and check the resulting place. If the switch cannot be confirmed, check both bookings before retrying.
- **Live lists:** hosts can select an activity, review the queue and export CSV. This view combines Going responses and registrations, so it may differ from the booking-only counter. [How the lists are calculated](docs/FEATURES.md#booking-and-interest-are-separate)

### At the venue

<p align="center">
  <a href="docs/assets/features/phone-plan-alerts.png"><img src="docs/assets/features/phone-plan-alerts.png" alt="Scroll to the host’s dress note and day details" width="248"></a>&ensp;
  <a href="docs/assets/features/qr-checkin.png"><img src="docs/assets/features/qr-checkin.png" alt="Open Attendance QR at the session door — sample code only" width="248"></a>&ensp;
  <a href="docs/assets/features/restaurants-ar.png"><img src="docs/assets/features/restaurants-ar.png" alt="Choose a day for food and reservations" width="248"></a>
</p>
<p align="center"><sub><b>1</b> Read the day’s dress note &nbsp; · &nbsp; <b>2</b> Show the attendance QR &nbsp; · &nbsp; <b>3</b> Check dining options</sub></p>

| Attendees | Hosts |
| --- | --- |
| Compare [all days](docs/assets/features/journey-en.png), required sessions and personal picks. | [Publish the programme](docs/assets/features/admin-schedule-ar.png) with times, rooms, capacity and attendance rules. |
| Carry [passes and travel documents](docs/assets/features/tickets-ar.png). Look up an [assigned space](docs/assets/features/room-reveal-en.png). | Manage [invites](docs/assets/features/admin-guests.png), [profiles](docs/assets/features/admin-profiles.png), [documents](docs/assets/features/admin-flight-tickets.png) and [space assignments](docs/assets/features/admin-rooms-ar.png). |
| Show the QR at the door. Find food, dedicated group hours, [people](docs/assets/features/people.png), photos, perks and support. | Check [session attendance](docs/assets/features/phone-admin-attendance.png), manage dining capacity and set [group hours](docs/assets/features/admin-group-hours.png). |
| Enter [solo or team competitions](docs/assets/features/phone-tournaments.png) and rate experiences. | Manage entries and draws, then [review feedback by category](docs/assets/features/admin-ratings.png). |

[Complete feature guide](docs/FEATURES.md) · [Host checklist](docs/ADMIN-GUIDE.md) · [Full-width host console](docs/assets/features/admin-dashboard-en.png)

## Single sign-on

Attendees can sign in with Google, Microsoft Entra ID or a registered custom OpenID Connect provider. **Navaar uses OAuth/OIDC, not SAML.** New accounts start as guests. The host role is assigned separately.

<p align="center">
  <a href="docs/assets/features/phone-login-en.png"><img src="docs/assets/features/phone-login-en.png" alt="Sign in by email" width="248"></a>&ensp;
  <a href="docs/assets/features/sso-mixed-en-390.png"><img src="docs/assets/features/sso-mixed-en-390.png" alt="Google, Microsoft and Okta next to email sign-in" width="248"></a>&ensp;
  <a href="docs/assets/features/sso-only-en-390.png"><img src="docs/assets/features/sso-only-en-390.png" alt="Microsoft as the only sign-in button" width="248"></a>
</p>
<p align="center"><sub><b>1</b> Email and password &nbsp; · &nbsp; <b>2</b> Google, Microsoft and Okta &nbsp; · &nbsp; <b>3</b> Microsoft only</sub></p>

**Start with Microsoft Entra ID and keep email available.** Enable Azure in Supabase, then add these public options to `.env.local` and restart Vite or rebuild:

```dotenv
VITE_AUTH_PROVIDERS=azure
VITE_AUTH_SCOPES="openid email profile"
VITE_AUTH_PASSWORD_DISABLED=false
```

| Register this address | Where it belongs |
| --- | --- |
| `https://<project-ref>.supabase.co/auth/v1/callback` | Microsoft app registration → Web redirect URI. Use the exact callback shown by Supabase. |
| `https://event.example.org/auth/callback` | Supabase → Auth → Redirect URLs. Replace the example origin with your app’s origin. |

For Google and Entra together use `VITE_AUTH_PROVIDERS=google,azure`. Add `custom:okta:Okta` only after registering `custom:okta` in Supabase.

[Provider setup and troubleshooting](docs/AUTHENTICATION.md#sso-single-sign-on) · [Reproduce the three screens](docs/AUTHENTICATION.md#compare-sign-in-modes) · [Arabic layout](docs/assets/features/sso-mixed-ar-360.png)

The screenshots show three signed-out builds. Test the round trip with your own provider before hiding the password form.

## Self-hosting

1. **One deployment per event.** Follow [Getting started](docs/GETTING-STARTED.md) for a fresh Supabase project, migrations, storage, functions, mail and the first host. Copy `.env.example` to `.env.local` and supply the browser settings.
2. **Set the clock.** Set `start_date`, `days` and `timezone` in `event_settings`. Match them in [the app defaults](src/config/app.ts) so the signed-out dates agree with the programme. Publish a test day before importing attendees.
3. **Install and check.** Serve `dist/` over HTTPS with a single-page fallback. Check an attendee account, a host account, a private push test and a real check-in. The cached shell can reopen offline; bookings still need a connection.

**Data and privacy.** An event can hold personal documents, attendance records and device subscriptions. Verify file assignments with separate test accounts. Keep privileged keys out of the frontend. [Security policy](SECURITY.md)

## Screenshots

**[Take the guided tour](docs/TOUR.md)** · 71 browser captures, including 43 phone layouts · [Viewports, routes and image hashes](docs/screenshots.json)

<details>
<summary><strong>Browse all 71 screenshots by workflow</strong></summary>

**Planning a day**

- [See the date, unread count and important notices](docs/assets/features/phone-plan-wide.png) · EN
- [Scroll to the host’s dress note and day details](docs/assets/features/phone-plan-alerts.png) · EN
- [Separate required and chosen sessions in Arabic](docs/assets/features/today-ar.png) · عربي
- [Find the room and time of a saved workshop](docs/assets/features/today-en.png) · EN
- [Switch to Full day to include sessions outside your agenda](docs/assets/features/phone-programme-all.png) · EN
- [Review the programme across all days](docs/assets/features/journey-en.png) · EN
- [Open Attendance QR at the session door — sample code only](docs/assets/features/qr-checkin.png) · EN
- [Before opening day, check the countdown](docs/assets/features/plan-before.png) · EN
- [Read the full Plan page in Arabic](docs/assets/features/plan-ar.png) · عربي
- [Scroll through the complete personal plan](docs/assets/features/plan-en.png) · EN

**Booking a session**

- [Browse the programme at narrow phone width](docs/assets/features/schedule-mobile.png) · EN
- [Explore a day and its filters in Arabic](docs/assets/features/schedule-program-ar.png) · عربي
- [Expand Print your first zine to see interest and booking controls](docs/assets/features/phone-seating.png) · EN
- [Open Printing on fabric when all seats are taken](docs/assets/features/waitlist.png) · EN
- [Join the local waitlist and see your position, not a confirmed seat](docs/assets/features/phone-tracks.png) · EN
- [Select Printing on fabric in Live lists — initial host view before the local join](docs/assets/features/phone-admin-queue.png) · EN
- [Expand Group hours for dedicated time slots](docs/assets/features/phone-group-hours.png) · EN
- [Browse team and individual competitions](docs/assets/features/phone-tournaments.png) · EN

**Push and inbox**

- [Allow push notifications and read previous announcements](docs/assets/features/notifications-en.png) · EN
- [Find the same opt-in and inbox in Arabic](docs/assets/features/notifications-ar.png) · عربي
- [Draft a bilingual update with high priority — unsent](docs/assets/features/phone-admin-notifications-en.png) · EN

**At the venue**

- [Open Directory for event services and support](docs/assets/features/directory.png) · EN
- [Look up an assigned table, zone and location](docs/assets/features/room-reveal-en.png) · EN
- [Choose a day for food and reservations](docs/assets/features/restaurants-ar.png) · عربي
- [Check personal travel details and assigned passes](docs/assets/features/tickets-ar.png) · عربي
- [Browse the attendee directory in Arabic](docs/assets/features/people.png) · عربي
- [Review available services and perks](docs/assets/features/benefits.png) · EN
- [Find the support team](docs/assets/features/help.png) · EN
- [Open shared photos before the first upload](docs/assets/features/shared-gallery.png) · EN

**Sign in on a phone**

- [Check the event dates before signing in](docs/assets/features/phone-splash-en.png) · EN
- [Open the event in Arabic](docs/assets/features/splash-ar.png) · عربي
- [Sign in by email](docs/assets/features/phone-login-en.png) · EN
- [Arabic sign-in form](docs/assets/features/login-ar.png) · عربي
- [See the configured provider buttons](docs/assets/features/phone-sso-login-en.png) · EN
- [Choose a provider in Arabic](docs/assets/features/sso-login-ar.png) · عربي
- [Compare the sign-in options on a narrow phone](docs/assets/features/sso-login-mobile-ar.png) · عربي
- [Request the host desk as an attendee and return to Plan — navigation check only](docs/assets/features/admin-guard-guest.png) · EN

**Running the event**

- [Check the host overview on a phone](docs/assets/features/phone-admin-dashboard-en.png) · EN
- [Open attendance for a session before scanning](docs/assets/features/phone-admin-attendance.png) · EN
- [Prepare the day from the full host desk](docs/assets/features/admin-dashboard-en.png) · EN
- [Edit the bilingual programme from the Arabic desk](docs/assets/features/admin-schedule-ar.png) · عربي
- [Read the confirmed list and waiting list before the demo join](docs/assets/features/admin-queue.png) · EN
- [Select another activity in Live lists](docs/assets/features/admin-live-lists-en.png) · EN
- [Review invited attendees](docs/assets/features/admin-guests.png) · EN
- [Find activated profiles](docs/assets/features/admin-profiles.png) · EN
- [Compare the roster count with check-ins](docs/assets/features/admin-attendance.png) · EN
- [Check the bilingual draft and previous updates — unsent](docs/assets/features/admin-notifications-en.png) · EN
- [Review assigned and excluded spaces in Arabic](docs/assets/features/admin-rooms-ar.png) · عربي
- [Check day-specific venue notes](docs/assets/features/admin-dress-code.png) · EN
- [Manage dining capacity and bookings by night](docs/assets/features/admin-restaurants.png) · EN
- [Manage dedicated group times](docs/assets/features/admin-group-hours.png) · EN
- [Check which attendees have assigned documents](docs/assets/features/admin-flight-tickets.png) · EN
- [Manage competitions and registrations](docs/assets/features/admin-tournaments.png) · EN
- [Choose a feedback category before ratings arrive](docs/assets/features/admin-ratings.png) · EN

**Larger views**

- [Read the complete personal plan on desktop](docs/assets/features/plan-wide.png) · EN
- [Review notices and day notes together](docs/assets/features/plan-alerts.png) · EN
- [Compare the full timetable with saved sessions](docs/assets/features/programme-all.png) · EN
- [Open a programme item for details and actions](docs/assets/features/explore.png) · EN
- [Review seat availability and interest choices](docs/assets/features/seating.png) · EN
- [Compare same-time tracks, one of them full](docs/assets/features/tracks.png) · EN
- [Review group times alongside the programme](docs/assets/features/group-hours.png) · EN
- [Check upcoming solo and team competitions](docs/assets/features/tournaments.png) · EN
- [Review push permission controls on desktop](docs/assets/features/push-settings.png) · EN
- [Read the event introduction](docs/assets/features/splash-en.png) · EN
- [Sign in without configured SSO](docs/assets/features/login-en.png) · EN
- [Compare optional sign-in providers](docs/assets/features/sso-login-desktop-en.png) · EN
- [Review SSO at a wider viewport](docs/assets/features/sso-login-en.png) · EN

**Sign-in configurations**

- [Google, Microsoft and Okta next to email sign-in](docs/assets/features/sso-mixed-en-390.png) · EN
- [Microsoft as the only sign-in button](docs/assets/features/sso-only-en-390.png) · EN
- [Google, Microsoft and Okta next to email sign-in · narrow layout](docs/assets/features/sso-mixed-ar-360.png) · عربي
- [Microsoft as the only sign-in button · narrow layout](docs/assets/features/sso-only-ar-360.png) · عربي

</details>

## Development

React 18, TypeScript, Vite and Tailwind CSS on the client. Supabase provides Auth, PostgreSQL, Storage and Edge Functions. [Architecture](docs/ARCHITECTURE.md) · [Dependencies](package.json)

| Start here | What you’ll find |
| --- | --- |
| `src/pages/` · `src/components/schedule/` | Attendee routes, host desk and booking controls |
| `src/fixtures/` · `fixtures.html` | Local event data and a clock you can set |
| `src/sw.ts` · `vite.config.ts` | Installable app, offline shell and push handling |
| `supabase/migrations/` · `supabase/functions/` | Database schema, access policies and server-side actions |

```sh
npm run dev        # Application with your project settings
npm run typecheck  # TypeScript
npm run lint       # Lint checks
npm test           # Local tests
npm run build      # Production files in dist/
```

[First deployment](docs/GETTING-STARTED.md) · [Event branding](docs/BRANDING.md) · [Browser checks](scripts/verify-browser.mjs)

## Contributing

For a schedule bug, include the event timezone, day, session time and booking state. For a notification issue, say whether the notice reached the inbox, the device, both or neither.

[Contributor guide](CONTRIBUTING.md) · [Report a security issue privately](SECURITY.md) · [Changelog](CHANGELOG.md)

## License

Code: [MIT](LICENSE). See the [brand and font notices](NOTICES.md) and the [branding guide](docs/BRANDING.md) for forks.

Built by [Waleed Alhamed](https://walhamed.com/) · [Back to quick start](#quick-start)
