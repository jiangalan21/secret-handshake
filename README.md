# Secret Handshake

A prototype of a feature I'd like Handshake to have for students. It is not affiliated with Handshake, and every person, company, job and message in it is made up.

## The problem

My Handshake inbox has about 150 messages. Some fit me and most don't, but the only way to find out is to open each one. Additionally, almost all of them are automated messages, so I find little reason to reply/engage with it.

## What it does

1. **Matched inbox.** AI reads each recruiter message, sums it up in one line, and sorts it into strong match, maybe or unlikely based on what it says and how well it fits your preferences. Changing your job preferences re-sorts them right away, and you can correct any label.
2. **Secret Handshake.** After you apply, the company offers three short, optional questions, 25 seconds each, answered in one to three words. AI checks what each answer means in the context of the question, so there is no fixed list of right answers. Stronger answers earn better moves, from a wave up to a secret handshake. The three moves play back as your own handshake with that company, and a recruiter then sees it.

**Why it helps:** students often wait a long time to hear back. Three short answers give a recruiter a quick sense of how someone thinks, so each application should take less time to review and everyone in the pool should hear back sooner. It speeds up the screening process, but it doesn't move anyone ahead of other students.

It can only help. You can skip it, you see your moves instead of a score, and recruiters shouldn't use it to screen anyone out or decide who to review first. It is also meant to be fun, like a curveball question in a job description. If you play, you get one try per application.

To see the whole flow, open the message from Mina Okafor, choose **Quick apply**, then **Shake on it**. **Reset demo** starts the prototype over.

## Run it

```sh
npm install
npm run dev     # local site
npm test        # matching, scoring and flow rules
npm run build   # type check and production build
```

## How I worked with AI

I used Claude to help flesh out my ideas, design the feature and write the code. The problem, the idea and the final rules of the game are mine. Claude suggested the names of the moves, and I kept them. The quotes are my own prompts, trimmed with "...".

**I started from a pain point I have as a user.**

> a big pain is the fact that i have a 150 messages in the inbox some of them might match or some might not and i have to manually go through each one.

**I considered students whose inbox looks different from mine.**

> even someone who doesn't have that many inboxed messages they havent read, receiving notifications in my actual gmail about potential roles is how i often use handshake ... i think it would be helpful to apply that same logic to inboxed messages.

**I proposed a solution with a clear purpose.**

> Let's call it the "Secret Handshake", the inspiration is derived from asymmetric/symmetric cryptography where only people who have the "Secret" can access whatever it is ...

> the main purpose of this feature is to incentivize more students to leverage the inboxes by offering a boost in priority for specific roles.

**I questioned my own ideas.** I thought about running the game as a chat with the recruiter, then saw the problem with it.

> the caveat with this is it feels like you are just answering more questions that are part of the application, so maybe not this exactly

**I threw out AI output that didn't work.** Claude's first sketch had the company open with an obvious answer to beat, which gave away a hint.

> do not give a hint ... make it a simple answer to the question, scored based on level of expertise

**I asked for criticism, then changed the feature.** I made it optional, hid the score, and replaced the priority boost with a faster process for everyone.

> assume your role is a student on handshake, how would you perceive this feature. give me an unbiased truthful opinion about these features

> it helps the screening process so students hear back faster and not necessarily gives them a "priority" over other students

**My rules for the agent:** the idea and reasons come from me, it lays out options and I choose before anything gets built, and its code needs tests for the rules that matter.

## One choice in the code

**The student's side sends only what they typed, never a score.** If the browser sent the result, anyone could edit it and fake a perfect handshake, which would be an unfair advantage in hiring. Instead, `src/server.ts` stands in for the server and decides the level itself. It ignores forged scores, late answers and repeats.

A game that affects hiring also invites two other attacks:

- **Cross-site scripting (XSS), or running code inside the game.** Blocked here: answers allow only letters, numbers and simple punctuation, React shows them as plain text, saved progress is checked on load, and a Content Security Policy stops inline scripts.
- **Cross-site request forgery (CSRF), or sabotaging someone else's score.** Another site could make a signed-in student's browser submit a bad answer. The prototype has no accounts, so this belongs on Handshake's servers: CSRF tokens, `SameSite` cookies, and a check that the student owns that application.

**What this doesn't cover yet:** with no real backend, these checks run in the browser, where someone determined could get around them. Before going live, scoring, the clock and the single attempt would have to move to Handshake's servers.

## When things go wrong

| State | What the student sees |
| --- | --- |
| Inbox loading | Placeholder rows while messages are sorted |
| Sorting fails | A short message, a retry button and every message, newest first |
| No strong matches | A suggestion to change preferences, with a button |
| Empty inbox | A note that new messages will be sorted there |
| Answer is sending | The button says "Checking" and the clock stops |
| Answer fails to send | The answer is kept, the clock stays stopped, and one button sends it again |
| Answer has unsafe characters | A message saying what to use instead |
| The page crashes | A reload button instead of a blank screen |

To see the errors, tick **Simulate errors** in the prototype label. The first try fails and the retry works. All of these fit a phone-sized screen too.

## How I'd tell if it works better for students

I would create web analytics to collect real data on my features and aggregate those into usable insights on how to improve, specifically:

**Matched inbox**

- **Main measure:** how many students reply to or apply from a message the AI matched to their preferences.
- **Comparison:** give half of students the matched inbox, keep the current one for the rest, and compare that number between them.
- **Warning sign:** how often students move a message out of "Unlikely to fit", because that means the AI hid something good.

**Secret Handshake**

- **Interest:** how many students choose to play, and how many finish.
- **Feedback:** a short survey after finishing, to understand whether it felt fun or just like more application questions.
- **Speed:** the time from applying to first reply, for students who play and students who skip, and how it impacts the recruiter's screening process.
- **Fairness:** focus groups with students who played and students who skipped, and how often each group hears back. The difference should be minor. If the group who skips hears back less, it isn't really optional, and I'd change or remove it.

## Assumptions

- **The AI is faked.** The inbox summaries are prewritten, matching follows fixed rules, and answers are checked against sample lists in `src/data/handshake.ts`, so some good answers won't be recognized. In a real version, a model would do all three, guided by each company's example answers.
- **The employer side is assumed, not built.** Companies would write their own questions using the AI so answers can be properly scored, and recruiters would see the moves and answers as something extra to talk about.
- **The recruiter's reply is scripted.** In a real version, a person would write it.
- Progress is saved only in your browser.
