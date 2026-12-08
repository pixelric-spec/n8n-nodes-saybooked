# n8n-nodes-saybooked

This is an n8n community node. It lets you use [Saybooked](https://saybooked.com) in your n8n workflows.

Saybooked is a booking API for AI receptionists and voice agents. Your agent sends the caller's own words ("Friday at four", "el viernes a las cuatro"), and Saybooked books, moves and cancels the appointment in your client's Google Calendar or Outlook calendar. Every booking is read back from the calendar before the answer says "booked".

[n8n](https://n8n.io/) is a [fair-code licensed](https://docs.n8n.io/reference/license/) workflow automation platform.

[Installation](#installation)  
[Operations](#operations)  
[Credentials](#credentials)  
[Compatibility](#compatibility)  
[Usage](#usage)  
[Resources](#resources)  
[Version history](#version-history)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation. The package name is `n8n-nodes-saybooked`.

## Operations

| Resource | Operation | What it does |
| --- | --- | --- |
| Availability | Get | Free appointment times, each with its day and time in words the agent can say |
| Booking | Create | Books from the day and time the caller said. The slot is checked again and the event is read back from the calendar |
| Booking | Find | Finds a caller's coming bookings by confirmation code or phone number |
| Booking | Reschedule | Moves a booking to a new day and time, if that time is free |
| Booking | Cancel | Cancels a booking by confirmation code or phone number |
| Booking | Get | One booking, checked against the calendar first |
| Booking | Get Many | Lists bookings, for example tomorrow's, to send reminders |
| Calendar | Get, Get Many | The connected calendars of your account and their booking rules |
| Call | Get | What one phone call really did: booked or not, and every failed attempt |
| Call | Get Missed Bookings | Calls that wanted an appointment and ended without one, with the reason |
| Connect Link | Create, Get | A link your client opens once to connect their Google or Outlook calendar |

The node can also be used as a tool by the n8n AI Agent node.

## Credentials

You need a Saybooked API key.

1. Sign in at [saybooked.com/dashboard](https://saybooked.com/dashboard). One real calendar is free, with unlimited bookings.
2. Open **Agent setup** and copy your API key. It starts with `sk_`.
3. In n8n, create a **Saybooked API** credential and paste the key.

Every account has a test calendar, so you can build and test a workflow before you connect a real one.

## Compatibility

Built with the official n8n node tools for the n8n nodes API version 1, and it passes their linter. Every operation was run against the live Saybooked API. The node has no run-time dependencies.

## Usage

### Words in, sentence out

Send the day and time as the caller said them. Do not turn them into a date in your prompt. Saybooked reads them in the time zone of the calendar owner, in English, Spanish, German, French, Portuguese or Italian.

Every answer has a `say` field: a sentence your agent can read to the caller, in the language of that calendar.

```json
{
  "status": "confirmed",
  "confirmation_code": "285007",
  "say": "You're booked for Tuesday 8 December at 9 AM. Your confirmation code is 2 8 5 0 0 7.",
  "verified": true
}
```

### Refusals are data, not errors

When a request is refused (the time is taken, the day can be read two ways, no booking was found), a voice agent still needs something to say. With **Return Refusals as Data** (under Options) switched on, which is the default, the node returns the refusal with `ok: false` and its sentence:

```json
{
  "ok": false,
  "error": {
    "code": "slot_taken",
    "say": "That time is taken. I can offer 9:30 AM, 10 AM or 10:30 AM the same day."
  }
}
```

A wrong API key, a rate limit and server errors always fail the node.

### Clients with several calendars

A practice with two dentists or a salon with three stylists has one group ID (`grp_...`). Pick it in the **Calendar** list as "(all calendars)". Put the name the caller said in **Staff**, and switch **Or Anyone** on for "Maya if she is free, otherwise anyone".

### Send the call ID

Put your voice platform's call ID in **Call ID** on every request of a call. Then **Call: Get** tells you what the call really did, and **Call: Get Missed Bookings** lists the callers who wanted an appointment and got none.

### Example workflow

[`examples/voice-agent-booking.json`](examples/voice-agent-booking.json) is a workflow your voice platform (Retell AI, Vapi, ElevenLabs, Bland or your own) calls as a tool: a webhook receives the caller's words, Saybooked books the appointment, and the answer goes back to the agent. Import it in n8n with **Import from file**.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [Saybooked documentation](https://saybooked.com/docs)
- [Templates for Retell AI, Vapi and a system prompt](https://saybooked.com/ai-receptionist-booking-templates)
- Support: axel@saybooked.com

## Version history

- **0.1.2**: first published version. Availability, bookings, calendars, calls and connect links.
