# Secret Handshake

A prototype of a feature I'd like Handshake to have for students. It is not affiliated with Handshake, and every person, company, job and message in it is made up.

## The problem

My Handshake inbox has about 150 messages. Some fit me and most don't, but the only way to find out is to open each one. Additionally, almost all of them are automated messages, so I find little reason to reply/engage with it.

## What it does

1. **Matched inbox.** Recruiter messages are sorted into strong match, maybe and unlikely, each with a one-line reason. Changing your job preferences re-sorts them right away, and you can correct any label.
2. **Secret Handshake.** After you apply, the company sends three short questions, 25 seconds each, answered in one to three words. Stronger answers earn more points, from a wave up to a secret handshake. The three moves play back as your own handshake with that company, and a recruiter then sees it.

You get one try per application. The score helps sort through applicants by having them answer quick, interview-like questions that is fun and engaging, but also never rejects anyone.

To see the whole flow, open the message from Mina Okafor, choose **Quick apply**, then **Shake on it**. **Reset demo** starts the prototype over.

## Run it

```sh
npm install
npm run dev     # local site
npm test        # matching, scoring and flow rules
npm run build   # type check and production build
```

## How I worked with AI

I used Claude to help flesh out my ideas for the feature, design it, and write the code. The problem, the idea and the final rules of the game are mine. Claude suggested the names of the moves, and I kept them.

My rules when working with an agent:

- The idea and the reasons for it come from me.
- It lays out options, and I choose before anything gets built.
- Its code needs tests for the rules that matter, like the single attempt.

**One output I threw out:** Claude's first sketch had the company open with an obvious answer that you had to beat. I cut it because it gave away a hint. A plain question scored by expertise is simpler and fairer.


## One choice in the code

Each application moves through a fixed list of phases (`src/state.ts`): applied, invited, playing, connected, seen, replied. Phases only move forward, so a second attempt isn't possible. The current question stores the time it ends rather than the seconds left, so reloading the page can't buy more time.

## Assumptions

- **Matching and scoring are fixed rules standing in for AI.** The answer lists are in `src/data/handshake.ts`. In a real version, companies would supply example answers for each level and a model would place answers that aren't listed.
- **The employer side is assumed, not built.** Companies would write their own questions and agree on the levels, and similar scores would appear to recruiters in random order.
- **The recruiter's reply is scripted.** In a real version, a person would write it.
- Progress is saved only in your browser.
