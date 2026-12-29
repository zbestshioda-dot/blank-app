# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
delegated: static HTML/CSS/JS, no build step; one small Node server without packages for the AI chat (Gemini, the key the owner already had). Separate from the three games in this repo.

## Users
Thai speakers who want a personal reading of work, money, love or timing (inferred from the reference site; not yet confirmed by the owner). Mostly on a phone (inferred).

## Product Purpose
ฤกษ์ดี: the visitor enters birth date, time and place, sees their Thai birth chart (ผูกดวง), then asks an AI questions about it.

## Capabilities and Constraints
- Confirmed: chart first, then AI chat. No prices on the home page yet.
- Built: chart in the browser by คัมภีร์สุริยยาตร์ (ten planets with มาตรฐานดาว, ทักษา, ตนุเศษ), how far the birth time is from the next sign, three ways to place ลัคนา, พฤหัส / เสาร์ / ราหู over two years, AI chat about the chart (10 questions a day each). Not built: accounts, payment.
- Asking sends planet positions, the weekday of birth and the chat text to Google; birth date and province fields are not sent. The page says so.
- Undecided: prices, sign-in, domain. The name has not been checked for prior use.

## Brand Commitments
- Name: ฤกษ์ดี
- Owner's binding reference: the black-and-gold style of horasard.com. Take the style; never its logo, text, video, reviews or layout.

## Evidence on Hand
One: 28 sign changes of 1970, 1997 and 2026 match published Thai almanacs to the minute (`suriya.test.js`). That is planet positions, not predictions. No reviews, user counts or named experts. Do not invent any. Example answers are labelled as examples.

## Product Principles
- The chart comes before the answer.
- Say plainly that this is AI, and that a reading is a guide, not a certainty.
- Ask only for what the chart needs.
