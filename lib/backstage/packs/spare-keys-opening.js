// Opening manuscript content pack; keep rendering, forms, state and learning evidence generic.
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
      "detail": "Friendly peacemaker. Childhood friend of Jax; owns fourteen guitars.",
      "anchor": [
        -2,
        0,
        -8
      ]
    },
    {
      "id": "jax",
      "name": "Jax",
      "role": "Lead guitar",
      "detail": "Ambitious, passionate, and convinced stardom is just around the corner.",
      "anchor": [
        2,
        0,
        -8
      ]
    },
    {
      "id": "maya",
      "name": "Maya",
      "role": "Singer and songwriter",
      "detail": "Talented, kind, and devoted to the music.",
      "anchor": [
        0,
        0,
        -7
      ]
    },
    {
      "id": "finn",
      "name": "Finn",
      "role": "Drummer",
      "detail": "Gifted, funny, and often underprepared.",
      "anchor": [
        0,
        0,
        -10
      ]
    },
    {
      "id": "riley",
      "name": "Riley",
      "role": "Bass",
      "detail": "Practices hard, values precision, and is sometimes a little too sure of herself.",
      "anchor": [
        -2.5,
        0,
        -9
      ]
    },
    {
      "id": "eli",
      "name": "Eli",
      "role": "Keys and audio",
      "detail": "Technical, organized, and particular about equipment.",
      "anchor": [
        2.7,
        0,
        -9
      ]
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
    "nextObjective": "Friday rehearsal — the next chapter"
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
    "rehearsal": "I’m starting to understand why they need a manager.",
    "general": "I'm here. Explore the garage, get to know everyone, and keep any useful details in your notebook.",
    "hired": "Congratulations, boss. We should probably keep an eye on the money."
  },
  "nodes": [
    {
      "id": "welcome",
      "speaker": "Noah",
      "text": "Glad you made it. Come on in. Don't worry about interrupting them. They're interrupting each other already.",
      "next": "vic_intro"
    },
    {
      "id": "vic_intro",
      "speaker": "Vic · private",
      "text": "Are you absolutely certain you want this job?",
      "next": "rehearsal"
    },
    {
      "id": "rehearsal",
      "speaker": "Scene",
      "text": "Inside, six musicians are rehearsing. Finn misses the ending of Somewhere Tonight. Riley stops playing.",
      "next": "eight"
    },
    {
      "id": "eight",
      "speaker": "Riley",
      "text": "Eight measures, Finn. Eight.",
      "next": "interpret"
    },
    {
      "id": "interpret",
      "speaker": "Finn",
      "text": "Artistic interpretation.",
      "next": "wrong"
    },
    {
      "id": "wrong",
      "speaker": "Riley",
      "text": "Playing it your own way is fine, Finn. Playing it wrong is something else entirely.",
      "next": "ending"
    },
    {
      "id": "ending",
      "speaker": "Scene",
      "text": "Maya sings the ending, and Finn tries again. The band finishes the song.",
      "choices": [
        {
          "label": "Ask about the song",
          "next": "song_intro"
        },
        {
          "label": "Let them finish",
          "next": "photo"
        }
      ]
    },
    {
      "id": "song_intro",
      "speaker": "Maya",
      "text": "Somewhere Tonight. It's one of our originals.",
      "next": "photo"
    },
    {
      "id": "photo",
      "speaker": "Scene",
      "text": "After rehearsal, Jax puts down his guitar. Noah finds an old photograph on his phone.",
      "next": "longway"
    },
    {
      "id": "longway",
      "speaker": "Jax",
      "text": "We've come a long way since we started.",
      "next": "hair"
    },
    {
      "id": "hair",
      "speaker": "Noah",
      "text": "Remember when we thought two guitars and no idea how to play them made us a band?",
      "next": "hair2"
    },
    {
      "id": "hair2",
      "speaker": "Jax",
      "text": "We were twelve!",
      "next": "hair3"
    },
    {
      "id": "hair3",
      "speaker": "Maya",
      "text": "Oh my goodness. Look at that hair!",
      "next": "hair4"
    },
    {
      "id": "hair4",
      "speaker": "Jax",
      "text": "That hairstyle was magnificent.",
      "next": "hair5"
    },
    {
      "id": "hair5",
      "speaker": "Noah",
      "text": "His mother cut it.",
      "next": "origins"
    },
    {
      "id": "origins",
      "speaker": "Maya",
      "text": "Have we ever told you how this whole ridiculous thing got started?",
      "next": "neighbors"
    },
    {
      "id": "neighbors",
      "speaker": "Scene",
      "text": "Jax and Noah were childhood neighbors who decided to become rock stars after a concert. They learned different songs. Their first audience was Noah's mother and a dog that eventually walked out.",
      "next": "dog"
    },
    {
      "id": "dog",
      "speaker": "Noah",
      "text": "Technically, the dog was our first walkout.",
      "next": "maya_origin"
    },
    {
      "id": "maya_origin",
      "speaker": "Scene",
      "text": "Noah heard Maya sing at a talent show after her microphone failed. She kept singing and the room fell silent.",
      "next": "maya_origin2"
    },
    {
      "id": "maya_origin2",
      "speaker": "Maya",
      "text": "He made it sound like an established musical group.",
      "next": "maya_origin3"
    },
    {
      "id": "maya_origin3",
      "speaker": "Jax",
      "text": "We had a name. And three amplifiers.",
      "next": "maya_origin4"
    },
    {
      "id": "maya_origin4",
      "speaker": "Maya",
      "text": "You had two members!",
      "next": "riley_origin"
    },
    {
      "id": "riley_origin",
      "speaker": "Scene",
      "text": "Riley filled in after the previous bassist injured his wrist. She learned the set in two days, including sections Jax hadn't learned.",
      "next": "riley_origin2"
    },
    {
      "id": "riley_origin2",
      "speaker": "Riley",
      "text": "I thought I was helping them for one afternoon.",
      "next": "riley_origin3"
    },
    {
      "id": "riley_origin3",
      "speaker": "Finn",
      "text": "And now you get to enjoy us every week.",
      "next": "riley_origin4"
    },
    {
      "id": "riley_origin4",
      "speaker": "Riley",
      "text": "Life takes some unfortunate turns.",
      "next": "eli_origin"
    },
    {
      "id": "eli_origin",
      "speaker": "Scene",
      "text": "Eli arrived to fix a buzzing speaker, sat at the keyboard, and helped create a new arrangement.",
      "next": "eli_origin2"
    },
    {
      "id": "eli_origin2",
      "speaker": "Jax",
      "text": "We called him to fix a speaker and accidentally got a keyboard player.",
      "next": "eli_origin3"
    },
    {
      "id": "eli_origin3",
      "speaker": "Eli",
      "text": "Your cables were a disgrace. They still are.",
      "next": "finn_origin"
    },
    {
      "id": "finn_origin",
      "speaker": "Scene",
      "text": "Finn showed up on the wrong day for his audition, without sticks.",
      "next": "finn_origin2"
    },
    {
      "id": "finn_origin2",
      "speaker": "Riley",
      "text": "We asked applicants to prepare two songs.",
      "next": "finn_origin3"
    },
    {
      "id": "finn_origin3",
      "speaker": "Finn",
      "text": "I prepared emotionally.",
      "next": "fair"
    },
    {
      "id": "fair",
      "speaker": "Scene",
      "text": "He played brilliantly. They hired him anyway. The band remembers its first community fair: a speaker failed, a string broke, Finn dropped a stick, and the audience sang along to Open Road.",
      "next": "identity"
    },
    {
      "id": "identity",
      "speaker": "Maya",
      "text": "We write our own songs. A little alternative pop-rock, classic energy with modern melodies.",
      "next": "openroad"
    },
    {
      "id": "openroad",
      "speaker": "Jax",
      "text": "Open Road is about chasing your dreams.",
      "next": "together"
    },
    {
      "id": "together",
      "speaker": "Noah",
      "text": "Better Together is about friendship.",
      "next": "tonight"
    },
    {
      "id": "tonight",
      "speaker": "Maya",
      "text": "Somewhere Tonight is about leaving your comfort zone.",
      "next": "intro"
    },
    {
      "id": "intro",
      "speaker": "Noah",
      "text": "Well, that's pretty much how we ended up here. What about you?",
      "form": {
        "id": "intro",
        "button": "Join the conversation",
        "fields": [
          {
            "id": "about",
            "label": "Introduce your fictional character: interests, strengths, or what brought you here.",
            "type": "textarea",
            "max": 500
          }
        ],
        "evidence": false
      },
      "next": "job"
    },
    {
      "id": "job",
      "speaker": "Maya",
      "text": "We've been talking about ourselves this whole time. Seriously, we want to spend more time making music. We need someone to handle the business side.",
      "next": "job2"
    },
    {
      "id": "job2",
      "speaker": "Noah",
      "text": "Hang out for a little while. Then we'll sit down and talk about the job.",
      "choices": [
        {
          "label": "Explore the garage",
          "next": "explore"
        },
        {
          "label": "Talk about the job",
          "next": "application_intro"
        }
      ]
    },
    {
      "id": "explore",
      "speaker": "Scene",
      "text": "Look around the garage. Open Contacts to learn who's who, or open the Band profile to see the three original songs. When you're ready, return to the job conversation.",
      "next": "application_intro",
      "continueLabel": "Ready to talk"
    },
    {
      "id": "application_intro",
      "speaker": "Maya",
      "text": "I put together a little application. Nothing too serious. We've never hired anybody before, so we're figuring it out as we go.",
      "next": "pizza"
    },
    {
      "id": "pizza",
      "speaker": "Finn",
      "text": "I wanted to include a question about favorite pizza toppings.",
      "next": "pizza2"
    },
    {
      "id": "pizza2",
      "speaker": "Maya",
      "text": "I removed it.",
      "next": "application"
    },
    {
      "id": "application",
      "speaker": "The Spare Keys · manager application",
      "text": "Tell us a little about the character you want to play. Use fictional information, not your real name, school, address or contact details.",
      "form": {
        "id": "application",
        "button": "Share application",
        "fields": [
          {
            "id": "name",
            "label": "Fictional manager name",
            "max": 50
          },
          {
            "id": "strengths",
            "label": "Interests and strengths",
            "type": "textarea",
            "max": 600
          },
          {
            "id": "why",
            "label": "Why would you like to manage The Spare Keys?",
            "type": "textarea",
            "max": 1000
          },
          {
            "id": "vision",
            "label": "What would you like us to have accomplished in a year?",
            "type": "textarea",
            "max": 1000
          }
        ],
        "evidence": true,
        "skill": "ELA-WRITING-BASELINE"
      },
      "next": "interview"
    },
    {
      "id": "interview",
      "speaker": "Maya",
      "text": "Thanks, {name}. Let's talk about what you've just shared. What would you do first to help us move toward that goal?",
      "form": {
        "id": "interview",
        "button": "Respond",
        "fields": [
          {
            "id": "response",
            "label": "Your first step",
            "type": "textarea",
            "max": 600
          }
        ],
        "evidence": false
      },
      "next": "budget_intro"
    },
    {
      "id": "budget_intro",
      "speaker": "Riley",
      "text": "One other thing. If you're going to manage us, you'll have to keep an eye on our money.",
      "next": "budget_jax"
    },
    {
      "id": "budget_jax",
      "speaker": "Jax",
      "text": "We're expecting significant financial growth.",
      "next": "balance"
    },
    {
      "id": "balance",
      "speaker": "Riley",
      "text": "We've got seventy-three dollars and twelve cents.",
      "next": "currently"
    },
    {
      "id": "currently",
      "speaker": "Jax",
      "text": "Currently.",
      "next": "cable"
    },
    {
      "id": "cable",
      "speaker": "Eli",
      "text": "We need to replace that microphone cable. Gus has one for fifteen bucks.",
      "next": "strings"
    },
    {
      "id": "strings",
      "speaker": "Noah",
      "text": "And I need strings. Twenty-one dollars for the ones I use.",
      "next": "budget1"
    },
    {
      "id": "budget1",
      "speaker": "Riley",
      "text": "Can we handle both of those? I want to know what we'd have left.",
      "form": {
        "id": "budget1",
        "button": "Tell Riley",
        "fields": [
          {
            "id": "answer",
            "label": "Your proposed balance or explanation",
            "max": 200
          }
        ],
        "skill": "MATH-DECIMAL-BASELINE",
        "expectedCents": 3712,
        "evidence": true
      },
      "next": "picks"
    },
    {
      "id": "picks",
      "speaker": "Noah",
      "text": "Oh, and I could use some picks. They're $6.75.",
      "next": "budget2"
    },
    {
      "id": "budget2",
      "speaker": "Eli",
      "text": "Let's keep some money in reserve. What would we have left if we bought all three?",
      "form": {
        "id": "budget2",
        "button": "Share your plan",
        "fields": [
          {
            "id": "answer",
            "label": "Your proposed balance or explanation",
            "max": 200
          }
        ],
        "skill": "MATH-DECIMAL-BASELINE",
        "expectedCents": 3037,
        "evidence": true
      },
      "next": "welcome_hire"
    },
    {
      "id": "welcome_hire",
      "speaker": "Maya",
      "text": "Well, {name}, welcome aboard. I think this is the beginning of something good.",
      "next": "hired",
      "action": "hire"
    },
    {
      "id": "hired",
      "speaker": "Vic · private",
      "text": "Congratulations, boss. We should probably keep an eye on the money.",
      "terminal": true
    }
  ]
};
