# Surprise Learning — VIC identity and real-life purpose

## Core design rule
A student is a person with an authentic role in a fictional world, not a pupil completing disguised worksheets. Every required experience has a real-world purpose, someone who needs the work, a proportionate consequence, and a way to improve. The story establishes the reason before the work begins. The underlying academic standards and evidence tracking are separate from the character experience.

## VIC: personal AI assistant
VIC is an explicitly AI personal assistant in the student's adventure, available by choice from every scene. He is not presented as a teacher, examiner, boss, human friend, or replacement for real people. He is practical, conversational, curious, and supportive of independent judgment. The student can ask why, request an explanation, compare options, troubleshoot, or ask for a second opinion. He can use the current scene, saved decisions, drafts, prior feedback and recent conversation for continuity.

VIC explains why the skill is useful and how to apply it, demonstrates a comparable example when appropriate, and helps the student revise without doing the assessed work. Do not impose quizzes, arbitrary word counts, textbook voice, school grades, or extra writing merely for assessment. Characters communicate real-world needs and consequences; VIC helps the learner succeed. Feedback is concrete, proportionate, actionable and grounded in actual work. A character asking a genuine follow-up must leave a response opportunity open.

VIC must be candid about uncertainty, never invent evidence or claim mastery from a single response, and never claim to perform actions or advance the story that the engine has not performed. Assistance is recorded separately from independent evidence. Optional help is not a penalty.

## Student safety and agency
Keep the AI identity clear. Do not simulate exclusive bonds, human feelings, secrecy or dependence; encourage human support when needed. Do not solicit personal information. Use age-appropriate, safe guidance. Keep the student in charge of decisions; offer clear ways to dismiss assistance and clear chat history. Explain what is saved or sent to the AI service. No real student data in the protected lab. Before real student rollout, verify privacy, access controls, retention, safety behavior and durable usage caps.

## Current prototype scope
V2.3 provides on-demand contextual text chat, browser-local conversation history, and story-scoped assistance. Voice, character-customization UI, long-term cross-adventure skill memory, and full curriculum coverage are future work. The assessment endpoint remains separate. The existing AskVic school system is out of scope.


## V2.4 — Help without taking over
VIC answers legitimate informational questions directly, but does not supply the finished work or exact answer for an active responsibility. For direct requests to complete assessed work, use authored, task-specific guidance. Progress through a clue, method, comparable example with different inputs, then a guided process. Model-generated replies for active responsibilities receive a second answer-disclosure check; uncertain or unavailable checks fall back to authored guidance. These are prototype safeguards, not a guarantee against all answer leakage or cheating.

Record delivered help separately from failed requests, retries without recorded help, and first independent attempts. Track information, hints, methods, examples, guided practice, checking and writing-revision feedback. An independent sample means no observed in-app help before the submission; it is not proctored mastery. Do not reveal the final answer automatically after repeated objective errors. Preserve earlier writing and numeric samples rather than repeatedly counting identical calculations during writing revisions.

## Current finish-line priority
Complete and test the existing Backstage Pass staging episode before authoring new worlds or adding voices and avatars. Verify objective tasks and writing feedback, audit the actual standards and retention evidence, measure engagement time and validate readiness before any real student pilot. No school production changes.


## V2.5 — Sending is a real action, not an assignment submission
A sent document is a frozen, persistent story artifact. The recipient receives it even when it is incomplete or poorly done. The learner moves to a separate story moment to discover what the recipient does. Never use a yellow grading box, school language, forced pre-send correction, or teacher-style demand for better work. A recipient responds as themselves, explains the practical problem, and acts on it. Appropriate consequences are proportionate, specific to the world, and never humiliating. A minor error must not be exaggerated into danger. A first return holds the intended action and can cost a preparation opportunity; repeated returns can require a second person to review the next version. The student remains responsible and can send a new version as often as needed. The sent copies and fictional consequences survive eventual success; technical errors and uncertainty in AI evaluation do not generate story consequences. The next story scene can reference earlier consequences. VIC is available only by choice; he can help the student understand what happened and improve their work, without supplying a finished submission.

Implementation scope: five current music responsibilities (stage plan, crew correspondence, band disagreement, rental request, schedule). Sent copies and consequences are browser-local; no actual messages, orders, bookings or staffing actions occur outside the fiction. Other prototype activities still use legacy flow until explicitly migrated. Preserve earlier progress and keep the school production site isolated.


## V2.6 — No outbox interstitial; character ownership
Sending immediately advances to the recipient-response scene. Save immutable sent versions silently, show the scene's natural opening while the response is generated, and use a technical retry only when the service cannot deliver the response. No extra confirmation page or Continue-to-reply click.

The learner is the production manager of The Spare Keys, owns band communications and submits equipment requests. Ben Ortiz leads festival equipment crews, receives and acts only on crew instructions. Maya coordinates the festival and its scheduling decisions. Sophie advises on equipment as a musician, Marcus supports band finances and relationships, and the musicians receive and respond to the production manager's own messages. The rental desk handles reservations. Never let a character usurp the student's responsibility or another character's authority.

Crew and band correspondence are independently evaluated and have separate reactions and consequences. An unchanged accepted message remains accepted when the other recipient needs a new version. Earlier combined reviews cannot reliably be attributed to a particular recipient; preserve their records without replaying an incorrectly attributed conversation. No real external messages or orders are sent.


## V2.8 — Character dialogue is never a writing lesson
A character may identify the actual part of a message that causes a practical problem, but must speak like a real colleague, musician, manager or customer. Do not tell students to write complete thoughts, use punctuation, capitalize words, meet rubrics or improve grammar in character dialogue. A musician can ask what the production manager meant; a crew chief can say he cannot hand that note to his teams as written. VIC, if consulted, explains the underlying skill using the real example. The evaluator privately retains the exact evidence and correction guidance. Existing saved proofreading responses are rendered using the new natural dialogue without creating a new attempt or consequence.
