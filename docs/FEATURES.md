# Navaar feature guide

## The attendee view

Start at **Plan** (`/home`). Choose a day and switch between **My agenda** and **Full day**. The next-session panel follows that choice. Open the attendance QR at check-in. `/today` groups required activities separately from sessions you chose; `/journey` shows the programme across days.

**Explore** (`/schedule`) is the place to decide. Filter all sessions and open a row to see the venue, attendance choices and capacity. Going, interested, planning and not going are separate choices. If a session has limited seats, use the booking action and check the result. A saved item alone does not guarantee admission. The programme and competitions tabs have separate views. Competition organizers can offer individual or team entries and a bracket.

**Passes** (`/tickets`) holds assigned documents when provided. **Directory** (`/more`) groups venue assignments, food bookings, people, photo sharing, perks and support. Updates appear under `/notifications`.

### What appears on Plan

The countdown uses the event calendar. On the selected day, look for the next session, important unread messages, pending actions, the current space assignment and any venue dress note. Shortcuts lead to All days, alerts, competitions, food, your space, perks and photos. The **bell** opens the personal [inbox and Web Push controls](NOTIFICATIONS.md); only subscribed devices can receive push. The host broadcast composer and scheduled reminders are separate.

### Booking and interest are separate

A participant can mark interest without booking. Registration order determines the seat or waitlist position in Explore. On the same day, capped organizer-reserved alternatives classified as reserved or mandatory and sharing a start time form a track choice, excluding group-only sessions and competitions. Switching asks for confirmation and can move you onto the waiting list. If release fails, the app checks both registrations. If both are present it tries to undo just the new one, preserving the earlier place. The two writes are not atomic: if the result cannot be confirmed, review both bookings before retrying. Unrelated overlapping sessions are not automatically cancelled.

The host’s **Live lists** view merges registrations and Going responses per attendee, using the earliest available timestamp, then applies the room capacity. Its totals can differ from the registration-only seat counter. Check the underlying records before treating a combined list as a booking manifest. [Walk through the sample queue](TOUR.md#try-the-waitlist).

## The host view

| Job | Where to go | Check afterwards |
| --- | --- | --- |
| Publish a session | `/admin/schedule` | Confirm the date, language, venue, capacity and a guest view. |
| Invite someone | `/admin/guests` and `/admin/profiles` | Confirm the attendee has the intended access. |
| Check attendance | `/admin/attendance` | Match the session and the expected check-in. |
| Manage capacity | `/admin/live-lists` | Select a session; compare confirmed and waitlisted counts. |
| Send an update | `/admin/notifications` | Review both languages and priority. Send to All is a broadcast; history is not delivery confirmation. |
| Offer extras | `/admin/rooms`, `/admin/restaurants`, `/admin/group-hours`, `/admin/dress-code` | Check the venue details from Directory. |
| Manage files | `/admin/flight-tickets` | Check the assignment; use the intended recipient only. |
| Run competitions | `/admin/tournaments` | Review registrations and draw. |
| Review feedback | `/admin/ratings` | Filter ratings by experience and read the comments. |

Admin pages require a separate role. Being invited to the event does not make someone a host. Test the real permissions on an isolated installation before opening registration.

## Installation choices

Use the [host guide](ADMIN-GUIDE.md) and [branding notes](BRANDING.md) before opening the event. [Authentication](AUTHENTICATION.md), [notifications](NOTIFICATIONS.md) and [architecture](ARCHITECTURE.md) describe service setup and limits. The [tour](TOUR.md) uses synthetic data; its sessions and people are not seeded by a deployment.
