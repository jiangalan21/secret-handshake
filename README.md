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

I used Claude to help flesh out my ideas for the feature, design it, and write the code. The problem, the idea and the final rules of the game are mine. Claude suggested the names of the moves, and I kept them.

These are my own prompts from that chat, trimmed with "..." but otherwise as I typed them.

**I started from a pain point I have as a user.**

> a big pain is the fact that i have a 150 messages in the inbox some of them might match or some might not and i have to manually go through each one.

> I only receive automated messages, and thus there is not an incentivization for me to look at my inbox in my opinion, let alone even respond ...

**I considered students whose inbox looks different from mine.**

> even someone who doesn't have that many inboxed messages they havent read, receiving notifications in my actual gmail about potential roles is how i often use handshake ... i think it would be helpful to apply that same logic to inboxed messages.

**I proposed a solution with a clear purpose.**

> I am thinking that on each job posting, there should be a small challenge. Let's call it the "Secret Handshake", the inspiration is derived from asymmetric/symmetric cryptography where only people who have the "Secret" can access whatever it is ...

> the main purpose of this feature is to incentivize more students to leverage the inboxes by offering a boost in priority for specific roles.

**I questioned my own ideas.** I thought about running the game as a chat with the recruiter, then saw the problem with it:

> the caveat with this is it feels like you are just answering more questions that are part of the application, so maybe not this exactly

**I threw out AI output that didn't work.** Claude's first sketch had the company open with an obvious answer that you had to beat. That gave away a hint, so I cut it:

> do not give a hint ... make it a simple answer to the question, scored based on level of expertise

**I asked for criticism, then changed the feature.** The challenge began as a priority boost. After this review, I made it optional and hid the score from students.

> assume your role is a student on handshake, how would you perceive this feature. give me an unbiased truthful opinion about these features

> It is not a definitive screen for applicants but now it is an optional feature that can only help and is meant to be fun, like when a job description asks a curveball question.

**I corrected the reasoning, too.** A priority boost for some students means a longer wait for others, so I changed the goal to a faster process:

> it helps the screening process so students hear back faster and not necessarily gives them a "priority" over other students

My rules when working with an agent:

- The idea and the reasons for it come from me.
- It lays out options, and I choose before anything gets built.
- Its code needs tests for the rules that matter, like the single attempt.

## One choice in the code

**The student's side sends only what they typed, never a level or a score.** If the browser sent the result, anyone could edit that request and give themselves a perfect handshake, which would be an unfair advantage in hiring.

- `src/server.ts` stands in for the server. It takes the question number and the typed answer, and decides the level itself. A request has no field for a score, and a forged one is ignored.
- It also checks the deadline and the question order, so late, repeated or skipped-ahead answers don't count.
- Saved progress is scored again from the answers when the page loads, so editing a saved level does nothing.

### Two attacks this feature would invite

A game that affects hiring gives people a reason to attack it, so I treated these as part of the feature.

**Cross-site scripting (XSS): running code inside the game.** A typed answer is shown to the student and later to a recruiter. If it could carry code, someone could run a script on the page where the game is supposed to be. The prototype blocks this in layers:

- Answers allow only letters, numbers and simple punctuation. `<img src=x onerror=alert(1)>` gets a clear message and is never scored or saved.
- React shows every answer as plain text, and the code never inserts raw HTML.
- Saved progress is checked on load (`src/storage.ts`). Unknown values are dropped, and a damaged save starts fresh instead of crashing.
- A Content Security Policy in the built page tells the browser to refuse inline scripts and block requests to other sites.

**Cross-site request forgery (CSRF): sabotaging someone else's score.** Another site could make a signed-in student's browser submit a bad answer and use up their one chance. The prototype has no accounts or requests to forge, so this can't be fixed here. On Handshake's servers, I would:

- Require a CSRF token with every answer, and check that the request came from Handshake's own site.
- Use `SameSite` cookies, so most requests started by other sites arrive signed out.
- Check that the signed-in student owns that application and hasn't already answered.
- Stop other sites from putting the game in a hidden frame (`frame-ancestors`).

**What this doesn't cover yet:** the prototype has no real backend, so its checks run in the browser, where someone determined could still get around them. Before going live, scoring, the clock, the single attempt and the example answers would all have to move to Handshake's servers.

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

**Inbox:** The main tracker is to measure the amount of applications students reply to or apply from a message that was matched to them by the AI on their preferences. Ideally, I would also conduct focus group testing where I'd give half of students the matched inbox and keep the current one for the rest then compare the mentioned statistic with a controlled baseline. I'd also watch how often students move a message out of "Unlikely to fit", because that means the AI hid something good.

**Secret Handshake:** I'd look at how many students choose to play, how many finish, and possibly add a feedback feature that pops up after finishing a handshake to understand whether they say it felt fun or just like more application questions. Then, ideally, cross reference this survey information with how often students hear back and the recruiter side of how it impacts their applicant screening process. 
Additionally, conduct focus groups for students who decided to skip the handshake and compare with students who completed it. Ideally, the difference in the amount each group hears back should be minor, since if the group who skips hear back less then it isn't really optional, and I'd change or remove it. It should help mainly to speed up the screening process so students can hear back faster. Specifically, we would measure the time from applying to first reply and compare for students who play and students who skip. 

## Assumptions

- **The AI is faked.** The inbox summaries are prewritten, matching follows fixed rules, and answers are checked against sample lists in `src/data/handshake.ts`, so some good answers won't be recognized. In a real version, a model would do all three, guided by each company's example answers.
- **The employer side is assumed, not built.** Companies would write their own questions using the AI so answers can be properly scored, and recruiters would see the moves and answers as something extra to talk about.
- **The recruiter's reply is scripted.** In a real version, a person would write it.
- Progress is saved only in your browser.
