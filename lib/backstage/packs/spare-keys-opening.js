// Recovered original and revised Studio manuscript; presentation metadata does not rewrite canon.
export const opening = {
  "id": "opening",
  "first": "welcome",
  "end": "hired",
  "location": "The garage",
  "actors": [
    {
      "id": "noah",
      "name": "Noah",
      "role": "Rhythm guitar",
      "detail": "Friendly peacemaker; fourteen guitars; childhood friend of Jax; close to Maya.",
      "anchor": [
        -2,
        0,
        -8
      ],
      "color": "#85c5ff"
    },
    {
      "id": "jax",
      "name": "Jax",
      "role": "Lead guitar",
      "detail": "Band is his identity; takes every gig; Hollywood tomorrow; nine guitars. Childhood friend of Noah.",
      "anchor": [
        2,
        0,
        -8
      ],
      "color": "#f4c66f"
    },
    {
      "id": "maya",
      "name": "Maya",
      "role": "Singer and songwriter",
      "detail": "Exceptionally talented, humble, kind; songwriter; attracts attention without seeking it. Close friend of Noah.",
      "anchor": [
        0,
        0,
        -7
      ],
      "color": "#f4a9ce"
    },
    {
      "id": "finn",
      "name": "Finn",
      "role": "Drummer",
      "detail": "Natural talent, rarely practices, sometimes ruins rehearsal; comic relief.",
      "anchor": [
        0,
        0,
        -10
      ],
      "color": "#ff9c6b"
    },
    {
      "id": "riley",
      "name": "Riley",
      "role": "Bass",
      "detail": "Confident musical authority, sometimes wrong; practices diligently; irritated by Finn; loyal underneath.",
      "anchor": [
        -2.5,
        0,
        -9
      ],
      "color": "#68dfc1"
    },
    {
      "id": "eli",
      "name": "Eli",
      "role": "Keys and audio",
      "detail": "Labels every cable; expert in audio, speakers, mixers; meticulous; comedy duo with Finn.",
      "anchor": [
        2.7,
        0,
        -9
      ],
      "color": "#bfc9fc"
    }
  ],
  "profile": {
    "name": "The Spare Keys",
    "genre": "Alternative pop-rock",
    "balanceCents": 7312,
    "songs": [
      "Open Road",
      "Better Together",
      "Somewhere Tonight"
    ],
    "stage": "Local unknowns",
    "fundsLabel": "Band account",
    "entityLabel": "Band profile",
    "roleBefore": "Prospective manager",
    "roleAfter": "Band manager",
    "nextObjective": "Friday rehearsal — the first festival envelope"
  },
  "tools": [
    {
      "id": "vic",
      "label": "Vic",
      "glyph": "V"
    },
    {
      "id": "notes",
      "label": "Notebook",
      "glyph": "N"
    },
    {
      "id": "messages",
      "label": "Messages",
      "glyph": "M"
    },
    {
      "id": "people",
      "label": "Contacts",
      "glyph": "C"
    },
    {
      "id": "map",
      "label": "Map",
      "glyph": "⌖"
    },
    {
      "id": "inventory",
      "label": "Inventory",
      "glyph": "I"
    },
    {
      "id": "profile",
      "label": "Band",
      "glyph": "B"
    },
    {
      "id": "funds",
      "label": "Finances",
      "glyph": "$"
    }
  ],
  "inventory": [
    {
      "id": "phone",
      "name": "Manager's phone",
      "detail": "Messages, contacts and Vic."
    },
    {
      "id": "notebook",
      "name": "Notebook",
      "detail": "Your own plans and observations."
    }
  ],
  "vic": {
    "welcome": "Are you absolutely certain you want this job?",
    "rehearsal": "Well, this is the band you're thinking about managing. Are you absolutely certain you want this job?",
    "general": "I'm here. Explore the garage, get to know everyone, and keep any useful details in your notebook.",
    "hired": "Congratulations, boss. We should probably keep an eye on the money."
  },
  "nodes": [
    {
      "id": "welcome",
      "speaker": "Scene",
      "text": "Noah opens the garage door. Inside, six musicians are rehearsing. You're here to meet the band about becoming their manager.",
      "sceneTitle": "Eight Miserable Measures",
      "next": "noah_welcome",
      "presentation": "action"
    },
    {
      "id": "noah_welcome",
      "speaker": "Noah",
      "text": "Glad you made it. Come on in. Don't worry about interrupting them. They're interrupting each other already.",
      "sceneTitle": "Eight Miserable Measures",
      "next": "rehearsal_0"
    },
    {
      "id": "rehearsal_0",
      "speaker": "Scene",
      "text": "Friday, 4:17 PM. The Garage.",
      "sceneTitle": "Eight Miserable Measures",
      "next": "rehearsal_1",
      "presentation": "action"
    },
    {
      "id": "rehearsal_1",
      "speaker": "Scene",
      "text": "The Spare Keys sounded like a professional band for twenty seconds. Then Finn missed his entrance.",
      "sceneTitle": "Eight Miserable Measures",
      "next": "rehearsal_2",
      "presentation": "action"
    },
    {
      "id": "rehearsal_2",
      "speaker": "Riley",
      "text": "Finn. Please tell me you learned the ending.",
      "sceneTitle": "Eight Miserable Measures",
      "next": "rehearsal_3"
    },
    {
      "id": "rehearsal_3",
      "speaker": "Finn",
      "text": "Define learned.",
      "sceneTitle": "Eight Miserable Measures",
      "next": "rehearsal_4"
    },
    {
      "id": "rehearsal_4",
      "speaker": "Riley",
      "text": "The thing where you listen to the music before rehearsal.",
      "sceneTitle": "Eight Miserable Measures",
      "next": "rehearsal_5"
    },
    {
      "id": "wrong",
      "speaker": "Riley",
      "text": "Playing it your own way is fine, Finn. Playing it wrong is something else entirely.",
      "sceneTitle": "The Band's Identity",
      "next": "identity_3"
    },
    {
      "id": "rehearsal_5",
      "speaker": "Finn",
      "text": "Oh. Then no.",
      "sceneTitle": "Eight Miserable Measures",
      "next": "eight_measures"
    },
    {
      "id": "eight_measures",
      "speaker": "Riley",
      "text": "Eight measures, Finn. Eight.",
      "sceneTitle": "Eight Miserable Measures",
      "next": "rehearsal_6"
    },
    {
      "id": "rehearsal_6",
      "speaker": "Scene",
      "text": "This was their fourth attempt at Somewhere Tonight. Maya wrote the lyrics about leaving the familiar behind. Eli created the keyboard introduction. Jax spent two weeks working on the guitar solo.",
      "sceneTitle": "Eight Miserable Measures",
      "next": "rehearsal_7",
      "presentation": "reference"
    },
    {
      "id": "rehearsal_7",
      "speaker": "Maya",
      "text": "Come on. I'll sing you through the ending. Follow me.",
      "sceneTitle": "Eight Miserable Measures",
      "next": "rehearsal_8"
    },
    {
      "id": "rehearsal_8",
      "speaker": "Scene",
      "text": "Maya sings the final section effortlessly. Even Riley smiles.",
      "sceneTitle": "Eight Miserable Measures",
      "next": "rehearsal_9",
      "presentation": "action"
    },
    {
      "id": "rehearsal_9",
      "speaker": "Jax",
      "text": "That's why we're going to be famous.",
      "sceneTitle": "Eight Miserable Measures",
      "next": "rehearsal_10"
    },
    {
      "id": "rehearsal_10",
      "speaker": "Noah",
      "text": "I thought we were going to be famous because you bought another guitar.",
      "sceneTitle": "Eight Miserable Measures",
      "next": "rehearsal_11"
    },
    {
      "id": "rehearsal_11",
      "speaker": "Jax",
      "text": "That's also a contributing factor.",
      "sceneTitle": "Eight Miserable Measures",
      "next": "rehearsal_12"
    },
    {
      "id": "rehearsal_12",
      "speaker": "Vic · private",
      "text": "Well, this is the band you're thinking about managing. Are you absolutely certain you want this job?",
      "sceneTitle": "Eight Miserable Measures",
      "next": "origins_0",
      "form": {
        "id": "vic_reply",
        "fields": [
          {
            "id": "reply",
            "label": "Reply privately to Vic (optional)",
            "type": "textarea",
            "max": 400
          }
        ],
        "button": "Reply",
        "evidence": false
      },
      "optional": true,
      "presentation": "phone"
    },
    {
      "id": "origins_0",
      "speaker": "Scene",
      "text": "After rehearsal, Jax puts down his guitar.",
      "sceneTitle": "How It All Started",
      "next": "origins_1",
      "presentation": "action"
    },
    {
      "id": "origins_1",
      "speaker": "Jax",
      "text": "We've come a long way since we started.",
      "sceneTitle": "How It All Started",
      "next": "origins_2"
    },
    {
      "id": "origins_2",
      "speaker": "Noah",
      "text": "Remember when we thought two guitars and no idea how to play them made us a band?",
      "sceneTitle": "How It All Started",
      "next": "origins_3"
    },
    {
      "id": "origins_3",
      "speaker": "Jax",
      "text": "We were twelve!",
      "sceneTitle": "How It All Started",
      "next": "origins_4"
    },
    {
      "id": "origins_4",
      "speaker": "Scene",
      "text": "Noah finds a photograph on his phone and shows you.",
      "sceneTitle": "How It All Started",
      "inspect": {
        "id": "first-photo",
        "label": "Look at Noah's photograph",
        "title": "An old photograph",
        "text": "Jax and Noah with their first guitars."
      },
      "next": "origins_5"
    },
    {
      "id": "origins_5",
      "speaker": "Maya",
      "text": "Oh my goodness. Look at that hair!",
      "sceneTitle": "How It All Started",
      "next": "origins_6"
    },
    {
      "id": "origins_6",
      "speaker": "Jax",
      "text": "That hairstyle was magnificent.",
      "sceneTitle": "How It All Started",
      "next": "origins_7"
    },
    {
      "id": "origins_7",
      "speaker": "Noah",
      "text": "His mother cut it.",
      "sceneTitle": "How It All Started",
      "next": "origins_8"
    },
    {
      "id": "origins_8",
      "speaker": "Maya",
      "text": "Have we ever told you how this whole ridiculous thing got started?",
      "sceneTitle": "How It All Started",
      "next": "origins_9"
    },
    {
      "id": "origins_9",
      "speaker": "Scene",
      "text": "Jax and Noah were childhood neighbors who decided to become rock stars after a concert. Their first audience was Noah's mother and a dog that eventually left.",
      "sceneTitle": "How It All Started",
      "next": "origins_10"
    },
    {
      "id": "origins_10",
      "speaker": "Noah",
      "text": "Technically, the dog was our first walkout.",
      "sceneTitle": "How It All Started",
      "next": "origins_11"
    },
    {
      "id": "origins_11",
      "speaker": "Scene",
      "text": "Noah heard Maya sing at a talent show after her microphone failed. She kept singing and the room fell silent.",
      "sceneTitle": "How It All Started",
      "next": "origins_12"
    },
    {
      "id": "origins_12",
      "speaker": "Maya",
      "text": "He made it sound like an established musical group.",
      "sceneTitle": "How It All Started",
      "next": "origins_13"
    },
    {
      "id": "origins_13",
      "speaker": "Jax",
      "text": "We had a name. And three amplifiers.",
      "sceneTitle": "How It All Started",
      "next": "origins_14"
    },
    {
      "id": "origins_14",
      "speaker": "Maya",
      "text": "You had two members!",
      "sceneTitle": "How It All Started",
      "next": "origins_15"
    },
    {
      "id": "origins_15",
      "speaker": "Scene",
      "text": "Riley filled in after the previous bassist injured his wrist. She learned the set in two days, including sections Jax hadn't learned.",
      "sceneTitle": "How It All Started",
      "next": "origins_16"
    },
    {
      "id": "origins_16",
      "speaker": "Riley",
      "text": "I thought I was helping them for one afternoon.",
      "sceneTitle": "How It All Started",
      "next": "origins_17"
    },
    {
      "id": "origins_17",
      "speaker": "Finn",
      "text": "And now you get to enjoy us every week.",
      "sceneTitle": "How It All Started",
      "next": "origins_18"
    },
    {
      "id": "origins_18",
      "speaker": "Riley",
      "text": "Life takes some unfortunate turns.",
      "sceneTitle": "How It All Started",
      "next": "origins_19"
    },
    {
      "id": "origins_19",
      "speaker": "Scene",
      "text": "Eli arrived to fix a buzzing speaker, sat at the keyboard, and helped create a new arrangement.",
      "sceneTitle": "How It All Started",
      "next": "origins_20"
    },
    {
      "id": "origins_20",
      "speaker": "Jax",
      "text": "We called him to fix a speaker and accidentally got a keyboard player.",
      "sceneTitle": "How It All Started",
      "next": "origins_21"
    },
    {
      "id": "origins_21",
      "speaker": "Eli",
      "text": "Your cables were a disgrace. They still are.",
      "sceneTitle": "How It All Started",
      "next": "origins_22"
    },
    {
      "id": "origins_22",
      "speaker": "Scene",
      "text": "Finn showed up on the wrong day for his audition, without sticks.",
      "sceneTitle": "How It All Started",
      "next": "origins_23"
    },
    {
      "id": "origins_23",
      "speaker": "Riley",
      "text": "We asked applicants to prepare two songs.",
      "sceneTitle": "How It All Started",
      "next": "origins_24"
    },
    {
      "id": "origins_24",
      "speaker": "Finn",
      "text": "I prepared emotionally.",
      "sceneTitle": "How It All Started",
      "next": "origins_25"
    },
    {
      "id": "origins_25",
      "speaker": "Scene",
      "text": "He played brilliantly. They hired him anyway.",
      "sceneTitle": "How It All Started",
      "next": "origins_26"
    },
    {
      "id": "origins_26",
      "speaker": "Scene",
      "text": "They remember the community fair: a speaker failed, a string broke, Finn dropped a stick, and the audience sang along to Open Road.",
      "sceneTitle": "How It All Started",
      "next": "identity_0"
    },
    {
      "id": "identity_0",
      "speaker": "Maya",
      "text": "Our music doesn't sound exactly like anybody else.",
      "sceneTitle": "The Band's Identity",
      "next": "identity_1"
    },
    {
      "id": "identity_1",
      "speaker": "Riley",
      "text": "That's because Finn keeps changing the drum parts.",
      "sceneTitle": "The Band's Identity",
      "next": "identity_2"
    },
    {
      "id": "identity_2",
      "speaker": "Finn",
      "text": "Artistic interpretation.",
      "sceneTitle": "The Band's Identity",
      "next": "wrong"
    },
    {
      "id": "identity_3",
      "speaker": "Scene",
      "text": "The Spare Keys play alternative pop-rock, combining classic rock energy with modern pop melodies. Their original songs feature guitar riffs, catchy choruses, layered keyboard sounds and lyrics about friendship, growing up and taking chances.",
      "sceneTitle": "The Band's Identity",
      "next": "identity_4",
      "presentation": "reference"
    },
    {
      "id": "identity_4",
      "speaker": "Scene",
      "text": "Maya begins with lyrics or a melody. Eli experiments with arrangements. Jax adds guitar parts. Noah, Riley and Finn shape the rhythm.",
      "sceneTitle": "The Band's Identity",
      "next": "identity_5",
      "presentation": "reference"
    },
    {
      "id": "identity_5",
      "speaker": "Scene",
      "text": "Open Road: chasing dreams. Better Together: friendship and cooperation. Somewhere Tonight: leaving your comfort zone.",
      "sceneTitle": "The Band's Identity",
      "next": "identity_6",
      "presentation": "reference"
    },
    {
      "id": "identity_6",
      "speaker": "Jax",
      "text": "We should start thinking about our first album.",
      "sceneTitle": "The Band's Identity",
      "next": "identity_7"
    },
    {
      "id": "identity_7",
      "speaker": "Riley",
      "text": "We should finish our third song.",
      "sceneTitle": "The Band's Identity",
      "next": "identity_8"
    },
    {
      "id": "identity_8",
      "speaker": "Noah",
      "text": "I found a guitar that would sound incredible on it.",
      "sceneTitle": "The Band's Identity",
      "next": "identity_9"
    },
    {
      "id": "identity_9",
      "speaker": "Eli",
      "text": "You have fourteen guitars.",
      "sceneTitle": "The Band's Identity",
      "next": "identity_10"
    },
    {
      "id": "identity_10",
      "speaker": "Noah",
      "text": "Thirteen and a half. One needs repairs.",
      "sceneTitle": "The Band's Identity",
      "next": "intro"
    },
    {
      "id": "intro",
      "speaker": "Noah",
      "text": "Well, that's pretty much how we ended up here. What about you?",
      "sceneTitle": "Meeting the manager",
      "next": "intro_maya"
    },
    {
      "id": "intro_maya",
      "speaker": "Maya",
      "text": "We've been talking about ourselves this whole time.",
      "sceneTitle": "Meeting the manager",
      "form": {
        "id": "intro",
        "fields": [
          {
            "id": "about",
            "label": "Introduce your fictional character, interests and ambitions.",
            "type": "textarea",
            "max": 900
          }
        ],
        "button": "Join the conversation",
        "evidence": false
      },
      "optional": true,
      "next": "manager_need_0"
    },
    {
      "id": "manager_need_0",
      "speaker": "Jax",
      "text": "Interested in becoming part of this?",
      "sceneTitle": "The Band's Identity",
      "next": "manager_need_1"
    },
    {
      "id": "manager_need_1",
      "speaker": "Riley",
      "text": "Before you answer, you should probably know why we're looking for a manager.",
      "sceneTitle": "The Band's Identity",
      "next": "manager_need_2"
    },
    {
      "id": "manager_need_2",
      "speaker": "Eli",
      "text": "Because we're incapable of organizing ourselves.",
      "sceneTitle": "The Band's Identity",
      "next": "manager_need_3"
    },
    {
      "id": "manager_need_3",
      "speaker": "Finn",
      "text": "Speak for yourself. I know exactly where my drums are.",
      "sceneTitle": "The Band's Identity",
      "next": "manager_need_4"
    },
    {
      "id": "manager_need_4",
      "speaker": "Riley",
      "text": "They're the largest objects in the room, Finn.",
      "sceneTitle": "The Band's Identity",
      "next": "manager_need_5"
    },
    {
      "id": "manager_need_5",
      "speaker": "Maya",
      "text": "Seriously, we want to spend more time making music. We need someone to handle the business side.",
      "sceneTitle": "The Band's Identity",
      "next": "manager_need_6"
    },
    {
      "id": "manager_need_6",
      "speaker": "Noah",
      "text": "Hang out for a little while. Then we'll sit down and talk about the job.",
      "sceneTitle": "The Band's Identity",
      "next": "explore_choice"
    },
    {
      "id": "explore_choice",
      "speaker": "Scene",
      "text": "",
      "sceneTitle": "Meet the musicians",
      "choices": [
        {
          "label": "Explore the garage and talk to the musicians",
          "next": "explore"
        },
        {
          "label": "Sit down with the band",
          "next": "job_chair"
        }
      ]
    },
    {
      "id": "explore",
      "speaker": "Scene",
      "text": "Take a break and speak to any of the six musicians. Ask about their music, ambitions, history or friendships. Conversations are optional; the characters have independent relationships.",
      "sceneTitle": "Meet the musicians",
      "explore": true,
      "continueLabel": "Sit down with the band",
      "next": "job_chair",
      "presentationText": "Look around. Who do you want to talk to?"
    },
    {
      "id": "job_chair",
      "speaker": "Scene",
      "text": "Jax pulls a folding chair into the middle of the garage.",
      "sceneTitle": "The Manager Application",
      "next": "jobsetup_1",
      "presentation": "action"
    },
    {
      "id": "jobsetup_1",
      "speaker": "Riley",
      "text": "We're interviewing our new manager.",
      "sceneTitle": "The Manager Application",
      "next": "jobsetup_2"
    },
    {
      "id": "jobsetup_2",
      "speaker": "Finn",
      "text": "Should I have worn something nicer?",
      "sceneTitle": "The Manager Application",
      "next": "jobsetup_3"
    },
    {
      "id": "jobsetup_3",
      "speaker": "Eli",
      "text": "You could have worn matching socks.",
      "sceneTitle": "The Manager Application",
      "next": "jobsetup_4"
    },
    {
      "id": "jobsetup_4",
      "speaker": "Maya",
      "text": "We've never had a manager before. We'd like to get to know you.",
      "sceneTitle": "The Manager Application",
      "next": "jobsetup_5"
    },
    {
      "id": "jobsetup_5",
      "speaker": "Vic · private",
      "text": "Try not to look too desperate. I'm fairly certain they're more desperate than you are.",
      "sceneTitle": "The Manager Application",
      "next": "clipboard_0",
      "presentation": "phone"
    },
    {
      "id": "clipboard_0",
      "speaker": "Scene",
      "text": "Maya brings over a clipboard.",
      "sceneTitle": "The Manager Application",
      "next": "clipboard_1",
      "presentation": "action"
    },
    {
      "id": "clipboard_1",
      "speaker": "Maya",
      "text": "I put together a little application. Nothing too serious. We've never hired anybody before, so we're figuring it out as we go.",
      "sceneTitle": "The Manager Application",
      "next": "clipboard_2"
    },
    {
      "id": "clipboard_2",
      "speaker": "Finn",
      "text": "I wanted to include a question about favorite pizza toppings.",
      "sceneTitle": "The Manager Application",
      "next": "clipboard_3"
    },
    {
      "id": "clipboard_3",
      "speaker": "Maya",
      "text": "I removed it.",
      "sceneTitle": "The Manager Application",
      "next": "application"
    },
    {
      "id": "application",
      "speaker": "The Spare Keys — Band Manager Application",
      "text": "",
      "sceneTitle": "The Manager Application",
      "form": {
        "id": "application",
        "button": "Share application",
        "fields": [
          {
            "id": "name",
            "label": "Character name:",
            "max": 50
          },
          {
            "id": "strengths",
            "label": "Tell us a little about yourself. What are your interests and what are you good at?",
            "type": "textarea",
            "max": 1000
          },
          {
            "id": "why",
            "label": "Now that you've spent time with us, why would you like to manage The Spare Keys?",
            "type": "textarea",
            "max": 1400
          },
          {
            "id": "vision",
            "label": "Imagine we've been working together for a year. What would you like us to have accomplished?",
            "type": "textarea",
            "max": 1400
          }
        ],
        "evidence": true,
        "skill": "ELA-WRITING-BASELINE"
      },
      "next": "interview_select"
    },
    {
      "id": "interview_select",
      "speaker": "Scene",
      "text": "The band reads the application.",
      "sceneTitle": "The Interview",
      "adaptive": true,
      "next": "interview_jax",
      "routes": [
        {
          "field": "strengths",
          "keywords": [
            "organize",
            "organizing",
            "organization",
            "plan",
            "planning",
            "schedule",
            "reliable",
            "responsibility",
            "leadership"
          ],
          "next": "interview_riley"
        },
        {
          "field": "why",
          "keywords": [
            "song",
            "music",
            "sing",
            "lyrics",
            "guitar",
            "melody",
            "play"
          ],
          "next": "interview_maya"
        },
        {
          "field": "vision",
          "keywords": [
            "tour",
            "album",
            "famous",
            "festival",
            "concert",
            "success",
            "perform",
            "stage"
          ],
          "next": "interview_jax"
        }
      ],
      "defaultNext": "interview_jax",
      "presentationText": "The band looks over your application."
    },
    {
      "id": "interview_jax",
      "speaker": "Jax",
      "text": "Where do you see this band going?",
      "sceneTitle": "The Interview",
      "form": {
        "id": "interview_jax",
        "button": "Reply",
        "fields": [
          {
            "id": "response",
            "label": "Your response",
            "type": "textarea",
            "max": 1000
          }
        ],
        "evidence": false
      },
      "optional": true,
      "contextField": "vision",
      "next": "interview_maya",
      "interviewRoute": {
        "questions": [
          "interview_jax",
          "interview_maya",
          "interview_riley"
        ],
        "after": "interview_finn"
      }
    },
    {
      "id": "interview_maya",
      "speaker": "Maya",
      "text": "What did you think of our music today?",
      "sceneTitle": "The Interview",
      "form": {
        "id": "interview_maya",
        "button": "Reply",
        "fields": [
          {
            "id": "response",
            "label": "Your response",
            "type": "textarea",
            "max": 1000
          }
        ],
        "evidence": false
      },
      "optional": true,
      "contextField": "why",
      "next": "interview_riley",
      "interviewRoute": {
        "questions": [
          "interview_jax",
          "interview_maya",
          "interview_riley"
        ],
        "after": "interview_finn"
      }
    },
    {
      "id": "interview_riley",
      "speaker": "Riley",
      "text": "What would you do if somebody kept showing up without practicing?",
      "sceneTitle": "The Interview",
      "form": {
        "id": "interview_riley",
        "button": "Reply",
        "fields": [
          {
            "id": "response",
            "label": "Your response",
            "type": "textarea",
            "max": 1000
          }
        ],
        "evidence": false
      },
      "optional": true,
      "contextField": "strengths",
      "next": "interview_finn",
      "interviewRoute": {
        "questions": [
          "interview_jax",
          "interview_maya",
          "interview_riley"
        ],
        "after": "interview_finn"
      }
    },
    {
      "id": "interview_finn",
      "speaker": "Finn",
      "text": "That feels unnecessarily specific.",
      "sceneTitle": "The Interview",
      "next": "interview_noah"
    },
    {
      "id": "interview_noah",
      "speaker": "Noah",
      "text": "How do you feel about buying guitars?",
      "sceneTitle": "The Interview",
      "next": "interview_eli"
    },
    {
      "id": "interview_eli",
      "speaker": "Eli",
      "text": "That's not an interview question.",
      "sceneTitle": "The Interview",
      "next": "budget_0"
    },
    {
      "id": "budget_0",
      "speaker": "Scene",
      "text": "Riley pulls out a notebook.",
      "sceneTitle": "The Budget Conversation",
      "next": "budget_1",
      "presentation": "action"
    },
    {
      "id": "budget_1",
      "speaker": "Riley",
      "text": "One other thing. If you're going to manage us, you'll have to keep an eye on our money.",
      "sceneTitle": "The Budget Conversation",
      "next": "budget_2"
    },
    {
      "id": "budget_2",
      "speaker": "Jax",
      "text": "We're expecting significant financial growth.",
      "sceneTitle": "The Budget Conversation",
      "next": "budget_3"
    },
    {
      "id": "budget_3",
      "speaker": "Riley",
      "text": "We've got seventy-three dollars and twelve cents.",
      "sceneTitle": "The Budget Conversation",
      "next": "budget_4"
    },
    {
      "id": "budget_4",
      "speaker": "Jax",
      "text": "Currently.",
      "sceneTitle": "The Budget Conversation",
      "next": "budget_5"
    },
    {
      "id": "budget_5",
      "speaker": "Eli",
      "text": "We need to replace that microphone cable. Gus has one for fifteen bucks.",
      "sceneTitle": "The Budget Conversation",
      "next": "budget_6"
    },
    {
      "id": "budget_6",
      "speaker": "Noah",
      "text": "And I need strings. Twenty-one dollars for the ones I use.",
      "sceneTitle": "The Budget Conversation",
      "next": "budget_7"
    },
    {
      "id": "budget_7",
      "speaker": "Riley",
      "text": "Can we handle both of those?",
      "sceneTitle": "The Budget Conversation",
      "form": {
        "id": "budget1",
        "button": "Tell Riley",
        "fields": [
          {
            "id": "answer",
            "label": "Your recommendation — can we afford both? Explain your thinking.",
            "type": "textarea",
            "max": 600
          }
        ],
        "skill": "MATH-DECIMAL-BASELINE",
        "expectedCents": 3712,
        "evidence": true
      },
      "optional": true,
      "next": "picks"
    },
    {
      "id": "picks",
      "speaker": "Noah",
      "text": "Oh, and I could use some picks. They're $6.75.",
      "sceneTitle": "The Budget Conversation",
      "next": "budget2"
    },
    {
      "id": "budget2",
      "speaker": "Eli",
      "text": "Let's keep some money in reserve. What would we have left if we bought all three?",
      "sceneTitle": "The Budget Conversation",
      "form": {
        "id": "budget2",
        "button": "Share your plan",
        "fields": [
          {
            "id": "answer",
            "label": "Your proposed remaining balance and recommendation",
            "type": "textarea",
            "max": 600
          }
        ],
        "skill": "MATH-DECIMAL-BASELINE",
        "expectedCents": 3037,
        "evidence": true
      },
      "optional": true,
      "next": "hire_0"
    },
    {
      "id": "hire_0",
      "speaker": "Maya",
      "text": "Well, I'm in.",
      "sceneTitle": "You're Hired!",
      "next": "hire_1"
    },
    {
      "id": "hire_1",
      "speaker": "Noah",
      "text": "Me too.",
      "sceneTitle": "You're Hired!",
      "next": "hire_2"
    },
    {
      "id": "hire_2",
      "speaker": "Eli",
      "text": "As long as nobody touches my cable organization system.",
      "sceneTitle": "You're Hired!",
      "next": "hire_3"
    },
    {
      "id": "hire_3",
      "speaker": "Finn",
      "text": "Do we get to vote on that separately?",
      "sceneTitle": "You're Hired!",
      "next": "hire_4"
    },
    {
      "id": "hire_4",
      "speaker": "Riley",
      "text": "No.",
      "sceneTitle": "You're Hired!",
      "next": "hire_5"
    },
    {
      "id": "hire_5",
      "speaker": "Jax",
      "text": "Welcome to The Spare Keys. You're officially our manager.",
      "sceneTitle": "You're Hired!",
      "action": "hire",
      "next": "hired"
    },
    {
      "id": "hired",
      "speaker": "Vic · private",
      "text": "Congratulations, boss. Six musicians, seventy-three dollars and a truly impressive collection of management challenges.",
      "sceneTitle": "You're Hired!",
      "terminal": true,
      "presentation": "phone"
    }
  ],
  "source": {
    "version": "2026-12-17",
    "note": "Recovered exact lines from original Studio and revised consolidated manuscript; later versions take precedence for origin sequence, introduction and budget. Not a recovered verbatim full conversation.",
    "originalStudio": [
      {
        "id": "01",
        "title": "Eight Miserable Measures",
        "story": "Friday, 4:17 PM. The Garage.\nThe Spare Keys sounded like a professional band for twenty seconds. Then Finn missed his entrance.\nRiley: Finn. Please tell me you learned the ending.\nFinn: Define learned.\nRiley: The thing where you listen to the music before rehearsal.\nFinn: Oh. Then no.\nThis was their fourth attempt at Somewhere Tonight. Maya wrote the lyrics about leaving the familiar behind. Eli created the keyboard introduction. Jax spent two weeks working on the guitar solo.\nMaya: Come on. I'll sing you through the ending. Follow me.\nMaya sings the final section effortlessly. Even Riley smiles.\nJax: That's why we're going to be famous.\nNoah: I thought we were going to be famous because you bought another guitar.\nJax: That's also a contributing factor.\nVic: Well, this is the band you're thinking about managing. Are you absolutely certain you want this job?",
        "game": "Observe rehearsal; optional private reply to Vic.",
        "academic": "Vocabulary: contributing, familiar, effortlessly. Context clues; character inference. No required assessment."
      },
      {
        "id": "02",
        "title": "How It All Started",
        "story": "Noah points to an old photograph of himself and Jax seven years ago.\nNoah: Look at his hair.\nJax: My hair was magnificent.\nNoah: Your mother cut it.\nThey bought their first guitars within a week of each other. Later Noah met Maya at a community talent show. Riley joined after hearing their former bassist. Eli arrived with a keyboard, two speakers and enough cables for a television studio. Finn joined last.\nAt the Maplewood Community Fair, a speaker failed, Jax broke a string and Finn dropped a stick. But when they played Open Road, people stopped walking and began singing along. For the first time they felt like more than friends making noise in a garage.",
        "game": "Inspect photograph; read or revisit band history.",
        "academic": "Sequence events; infer significance of first performance. Vocabulary: magnificent, community."
      },
      {
        "id": "03",
        "title": "The Band's Identity",
        "story": "Maya: Our music doesn't sound exactly like anybody else.\nRiley: That's because Finn keeps changing the drum parts.\nFinn: Artistic interpretation.\nThe Spare Keys play alternative pop-rock, combining classic rock energy with modern pop melodies. Their original songs feature guitar riffs, catchy choruses, layered keyboard sounds and lyrics about friendship, growing up and taking chances.\nMaya begins with lyrics or a melody. Eli experiments with arrangements. Jax adds guitar parts. Noah, Riley and Finn shape the rhythm.\nOpen Road: chasing dreams. Better Together: friendship and cooperation. Somewhere Tonight: leaving your comfort zone.\nJax: We should start thinking about our first album.\nRiley: We should finish our third song.\nNoah: I found a guitar that would sound incredible on it.\nEli: You have fourteen guitars.\nNoah: Thirteen and a half. One needs repairs.",
        "game": "Explore songs and band identity; ask Vic about unfamiliar words.",
        "academic": "Vocabulary: artistic interpretation, distinctive, arrangement, melody. Context clues; main idea, details and themes."
      },
      {
        "id": "04A",
        "title": "Meet the Musicians",
        "story": "Take a break and speak to any of the six musicians. Ask about their music, ambitions, history or friendships. Conversations are optional; the characters have independent relationships.",
        "game": "Choose a character; optional conversation.",
        "academic": "Optional comprehension evidence only where independently demonstrated."
      },
      {
        "id": "04B",
        "title": "The Job Application",
        "story": "Jax pulls a folding chair into the middle of the garage.\nRiley: We're interviewing our new manager.\nFinn: Should I have worn something nicer?\nEli: You could have worn matching socks.\nMaya: We've never had a manager before. We'd like to get to know you.\nVic: Try not to look too desperate. I'm fairly certain they're more desperate than you are.",
        "game": "Introduce your character; why do you want to manage The Spare Keys? What strengths would you bring?",
        "academic": "Baseline writing: conventions, organization, reasons, vocabulary. Hiring guaranteed."
      },
      {
        "id": "04C",
        "title": "The Interview",
        "story": "Jax: Where do you see this band going?\nMaya: What did you think of our music today?\nRiley: What would you do if somebody kept showing up without practicing?\nFinn: That feels unnecessarily specific.\nNoah: How do you feel about buying guitars?\nEli: That's not an interview question.",
        "game": "Respond to the musicians in your own words.",
        "academic": "Baseline comprehension and reasoning. Do not grade hiring eligibility."
      },
      {
        "id": "04D",
        "title": "The Budget Conversation",
        "story": "Riley: We have seventy-three dollars and twelve cents.\nJax: We're temporarily between fortunes.\nEli: We need replacement microphone cables and guitar strings before our next performance.\nCables: $24.50. Strings: $16.75.\nRiley: If we buy both, how much money will we have left? Should we keep more in reserve?",
        "game": "Enter remaining funds and explain your recommendation.",
        "academic": "Baseline decimal operations and reasoning. Author key: $31.87. No answer disclosure in player view."
      },
      {
        "id": "04E",
        "title": "You're Hired!",
        "story": "Maya: Well, I'm in.\nNoah: Me too.\nEli: As long as nobody touches my cable organization system.\nFinn: Do we get to vote on that separately?\nRiley: No.\nJax: Welcome to The Spare Keys. You're officially our manager.\nVic: Congratulations, boss. Six musicians, seventy-three dollars and a truly impressive collection of management challenges.",
        "game": "Accept backstage pass; unlock finances, schedule, contacts, documents.",
        "academic": "All applicants hired regardless of baseline. Assisted answers do not earn mastery."
      }
    ],
    "revisedManuscript": [
      [
        "01",
        "Arrival at the garage",
        "Opening",
        "Noah opens the garage door. Inside, six musicians are rehearsing. You're here to meet the band about becoming their manager.\n\nNOAH: Glad you made it. Come on in. Don't worry about interrupting them. They're interrupting each other already.\n\nVIC (private): Are you absolutely certain you want this job?\n\nFinn misses the ending of Somewhere Tonight. Riley stops playing.\n\nRILEY: Eight measures, Finn. Eight.\nFINN: Artistic interpretation.\nRILEY: Playing it your own way is fine, Finn. Playing it wrong is something else entirely.\nMAYA sings the ending; Finn tries again.",
        "Join the conversation whenever you want, or watch rehearsal.",
        "Cinematic and voluntary conversation; vocabulary in context, no assessment."
      ],
      [
        "02",
        "How it all started",
        "Opening",
        "After rehearsal, Jax puts down his guitar.\nJAX: We've come a long way since we started.\nNOAH: Remember when we thought two guitars and no idea how to play them made us a band?\nJAX: We were twelve!\nNoah finds a photograph on his phone and shows you.\nMAYA: Oh my goodness. Look at that hair!\nJAX: That hairstyle was magnificent.\nNOAH: His mother cut it.\nMAYA: Have we ever told you how this whole ridiculous thing got started?\n\nJax and Noah were childhood neighbors who decided to become rock stars after a concert. Their first audience was Noah's mother and a dog that eventually left.\nNOAH: Technically, the dog was our first walkout.\n\nNoah heard Maya sing at a talent show after her microphone failed. She kept singing and the room fell silent.\nMAYA: He made it sound like an established musical group.\nJAX: We had a name. And three amplifiers.\nMAYA: You had two members!\n\nRiley filled in after the previous bassist injured his wrist. She learned the set in two days, including sections Jax hadn't learned.\nRILEY: I thought I was helping them for one afternoon.\nFINN: And now you get to enjoy us every week.\nRILEY: Life takes some unfortunate turns.\n\nEli arrived to fix a buzzing speaker, sat at the keyboard, and helped create a new arrangement.\nJAX: We called him to fix a speaker and accidentally got a keyboard player.\nELI: Your cables were a disgrace. They still are.\n\nFinn showed up on the wrong day for his audition, without sticks.\nRILEY: We asked applicants to prepare two songs.\nFINN: I prepared emotionally.\nHe played brilliantly. They hired him anyway.\n\nThey remember the community fair: a speaker failed, a string broke, Finn dropped a stick, and the audience sang along to Open Road.",
        "Optional conversation and exploration.",
        "Narrative exposure, sequencing, cause/effect, perspective; not mastery."
      ],
      [
        "03",
        "The band's identity",
        "Opening",
        "MAYA: We write our own songs. A little alternative pop-rock, classic energy with modern melodies.\nJAX: Open Road is about chasing your dreams.\nNOAH: Better Together is about friendship.\nMAYA: Somewhere Tonight is about leaving your comfort zone.\n\nNOAH: Well, that's pretty much how we ended up here. What about you?\nMAYA: We've been talking about ourselves this whole time.\n\nJAX: Interested in becoming part of this?\nRILEY: Before you answer, you should probably know why we're looking for a manager.\nELI: Because we're incapable of organizing ourselves.\nFINN: Speak for yourself. I know exactly where my drums are.\nRILEY: They're the largest objects in the room, Finn.\nMAYA: Seriously, we want to spend more time making music. We need someone to handle the business side.\nNOAH: Hang out for a little while. Then we'll sit down and talk about the job.",
        "Introduce your fictional character, interests and ambitions. Optional exploration; no forced interviews with all six.",
        "Unassessed social conversation; authentic student agency."
      ],
      [
        "04A",
        "The manager application",
        "Hiring",
        "Maya brings over a clipboard.\nMAYA: I put together a little application. Nothing too serious. We've never hired anybody before, so we're figuring it out as we go.\nFINN: I wanted to include a question about favorite pizza toppings.\nMAYA: I removed it.\n\nTHE SPARE KEYS — BAND MANAGER APPLICATION\nCharacter name:\nTell us a little about yourself. What are your interests and what are you good at?\nNow that you've spent time with us, why would you like to manage The Spare Keys?\nImagine we've been working together for a year. What would you like us to have accomplished?",
        "Write the fictional application. No real personal identifying information.",
        "Writing baseline; preserve original, record support, no hiring consequence."
      ],
      [
        "04B",
        "Interview and first budget",
        "Hiring",
        "The band reads the application. The interview adapts to the manager's actual interests and ideas. Jax may discuss ambitions; Maya may ask what the manager likes about their music; Eli may discuss organization; Riley may ask about handling unreliable colleagues.\n\nRiley pulls out a notebook.\nRILEY: One other thing. If you're going to manage us, you'll have to keep an eye on our money.\nJAX: We're expecting significant financial growth.\nRILEY: We've got seventy-three dollars and twelve cents.\nJAX: Currently.\nELI: We need to replace that microphone cable. Gus has one for fifteen bucks.\nNOAH: And I need strings. Twenty-one dollars for the ones I use.\nRILEY: Can we handle both of those?\n\nAfter the manager responds, Noah mentions picks costing $6.75. Eli wants to preserve a reserve. The band discusses the manager's plan.\n\nWhatever the academic baseline, the band welcomes the manager. Unlock notebook, band account and profiles. Purchases discussed, not made.",
        "Respond to the budget and interview; celebrate being hired.",
        "Baseline decimals and writing; $73.12 starting balance; keep proposed purchases separate."
      ]
    ]
  },
  "conversations": {
    "noah": {
      "name": "Noah",
      "topics": [
        [
          "The first band",
          "Technically, the dog was our first walkout."
        ],
        [
          "Guitars",
          "Thirteen and a half. One needs repairs."
        ]
      ]
    },
    "jax": {
      "name": "Jax",
      "topics": [
        [
          "The future",
          "We should start thinking about our first album."
        ],
        [
          "Open Road",
          "Open Road is about chasing your dreams."
        ]
      ]
    },
    "maya": {
      "name": "Maya",
      "topics": [
        [
          "Our music",
          "Our music doesn't sound exactly like anybody else."
        ],
        [
          "Somewhere Tonight",
          "Somewhere Tonight is about leaving your comfort zone."
        ]
      ]
    },
    "finn": {
      "name": "Finn",
      "topics": [
        [
          "Audition",
          "I prepared emotionally."
        ],
        [
          "Rehearsal",
          "Artistic interpretation."
        ]
      ]
    },
    "riley": {
      "name": "Riley",
      "topics": [
        [
          "Rehearsal",
          "The thing where you listen to the music before rehearsal."
        ],
        [
          "Our songs",
          "We should finish our third song."
        ]
      ]
    },
    "eli": {
      "name": "Eli",
      "topics": [
        [
          "Equipment",
          "Your cables were a disgrace. They still are."
        ],
        [
          "Guitars",
          "You have fourteen guitars."
        ]
      ]
    }
  },
  "revision": "studio-restored-2026-12-18",
  "presentation": {
    "sceneLabel": "Friday · 4:17 PM",
    "actorLabels": true,
    "referenceTitle": "Band dossier",
    "referenceNodes": [
      "rehearsal_6",
      "identity_3",
      "identity_4",
      "identity_5"
    ],
    "phoneTitle": "Vic",
    "phoneColor": "#85e8fc",
    "beatLimit": 5
  }
};
