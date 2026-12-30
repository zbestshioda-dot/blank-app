# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
delegated: static HTML/CSS/JS, no build step; one small Node server without packages that only sends files. Separate from the three games in this repo.

## Users
Thai speakers who want a personal reading of work, money, love or timing (inferred from the reference site; not yet confirmed by the owner). Mostly on a phone (inferred).

## Product Purpose
ฤกษ์ดี: the visitor enters birth date, time and place, sees their Thai birth chart (ผูกดวง), then reads a full reading of six matters from it.

## Capabilities and Constraints
- Confirmed (29 Dec 2026): chart first, then the written reading of six matters. The AI chat is switched off by the owner, kept in the code (README). No prices on the home page yet.
- Built: chart in the browser by คัมภีร์สุริยยาตร์ (ten planets with มาตรฐานดาว, ทักษา, ตนุเศษ), how far the birth time is from the next sign, three ways to place ลัคนา, พฤหัส / เสาร์ / ราหู over two years, the full reading (work, money, love, family, side income, health: main point, strengths, care, dates ahead; 235 written sentences, `reading.js`). Not built: accounts, payment.
- Nothing the visitor enters leaves the browser. The page says so.
- Undecided: prices, sign-in, domain. The name has not been checked for prior use.

## Brand Commitments
- Name: ฤกษ์ดี
- Owner's binding reference: the black-and-gold style of horasard.com. Take the style; never its logo, text, video, reviews or layout. Later rule (29 Dec): it must not look like that site; black and gold is all they may share.

## Evidence on Hand
One: 28 sign changes of 1970, 1997 and 2026 match published Thai almanacs to the minute (`suriya.test.js`). That is planet positions, not predictions. The sentences of the reading were written from the general meaning of houses and planets; no astrologer has checked them. No reviews, user counts or named experts. Do not invent any. Example answers are labelled as examples.

## Product Principles
- The chart comes before the answer.
- Say where every sentence comes from (which planet, which house), and that a reading is a guide, not a certainty.
- Ask only for what the chart needs.
