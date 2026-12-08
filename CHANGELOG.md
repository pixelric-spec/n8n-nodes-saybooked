# Changelog

## 0.1.3

Changes asked for in the n8n verification review:

- Booking → Get Many and Call → Get Missed Bookings have Return All, and Limit when Return All is off. The node follows the API's cursor from page to page.
- Optional fields moved into Options: Day (Availability → Get), Attendee Name and Attendee Phone (Booking → Create), and Return Refusals as Data. Refusals are still returned as data when the option is not set.
- Booking → Find, Reschedule and Cancel have a Find By selector (Confirmation Code or Phone), and the chosen field is required.
- Removed subcategories from the codex file.

## 0.1.2

First published version: availability, bookings (create, find, reschedule, cancel, get, get many), calendars, calls and connect links.
