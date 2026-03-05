/**
 * Pre-built bank of common interview questions.
 * Same shape as personalized_questions from interview prep so both
 * can be used interchangeably in the Coach UI.
 */
export const QUESTION_BANK = [
  // ── BEHAVIORAL (8) ──
  {
    category: "behavioral",
    question: "Tell me about a time you had to work under a tight deadline.",
    why_they_ask: "Tests time management, prioritization, and how you handle pressure.",
    star_hint: "Think of a specific project with a hard deadline. Focus on what YOU did to manage the timeline.",
  },
  {
    category: "behavioral",
    question: "Describe a situation where you had a conflict with a teammate.",
    why_they_ask: "Evaluates interpersonal skills, empathy, and conflict resolution ability.",
    star_hint: "Pick a real disagreement. Emphasize how you listened, compromised, and what the resolution was.",
  },
  {
    category: "behavioral",
    question: "Tell me about a time you failed at something.",
    why_they_ask: "Tests self-awareness, resilience, and ability to learn from mistakes.",
    star_hint: "Choose a genuine failure. Focus heavily on what you learned and how you applied it later.",
  },
  {
    category: "behavioral",
    question: "Give an example of when you took initiative without being asked.",
    why_they_ask: "Assesses proactivity, leadership potential, and ownership mindset.",
    star_hint: "Pick a situation where you identified a problem or opportunity on your own.",
  },
  {
    category: "behavioral",
    question: "Describe a time you had to learn something new quickly.",
    why_they_ask: "Evaluates adaptability, learning agility, and resourcefulness.",
    star_hint: "Focus on your learning strategy and how fast you became productive.",
  },
  {
    category: "behavioral",
    question: "Tell me about your most significant accomplishment.",
    why_they_ask: "Reveals what you value, your impact level, and ability to articulate results.",
    star_hint: "Choose something with measurable results. Quantify the impact.",
  },
  {
    category: "behavioral",
    question: "Describe a time you received critical feedback.",
    why_they_ask: "Tests coachability, emotional maturity, and growth mindset.",
    star_hint: "Be honest about the feedback. Show what you changed as a result.",
  },
  {
    category: "behavioral",
    question: "Tell me about a time you had to persuade someone to see your point of view.",
    why_they_ask: "Assesses communication skills, influence, and empathy.",
    star_hint: "Focus on understanding their perspective first, then how you presented your case.",
  },

  // ── SITUATIONAL (8) ──
  {
    category: "situational",
    question: "What would you do if you disagreed with your manager's decision?",
    why_they_ask: "Tests professionalism, communication skills, and ability to navigate hierarchy.",
    star_hint: "Show respect while advocating. Mention a time you actually navigated this.",
  },
  {
    category: "situational",
    question: "How would you handle being assigned a project in an area you know nothing about?",
    why_they_ask: "Evaluates learning agility, resourcefulness, and honesty about limitations.",
    star_hint: "Outline a concrete learning plan: research, mentors, milestones.",
  },
  {
    category: "situational",
    question: "What would you do if you noticed a teammate was struggling but not asking for help?",
    why_they_ask: "Assesses empathy, team awareness, and collaborative instincts.",
    star_hint: "Show you'd approach with care, not judgment. Mention psychological safety.",
  },
  {
    category: "situational",
    question: "How would you prioritize if you had three urgent tasks due at the same time?",
    why_they_ask: "Tests prioritization frameworks, communication, and stakeholder management.",
    star_hint: "Mention a framework (urgency vs. impact). Show you'd communicate proactively.",
  },
  {
    category: "situational",
    question: "What would you do if you realized you made a significant mistake on a project?",
    why_they_ask: "Evaluates accountability, problem-solving, and communication under pressure.",
    star_hint: "Show ownership first, then systematic fix. Never hide the mistake.",
  },
  {
    category: "situational",
    question: "How would you approach starting a new job where no one has time to train you?",
    why_they_ask: "Tests self-sufficiency, initiative, and ability to figure things out independently.",
    star_hint: "Documentation, observation, small wins, asking targeted questions.",
  },
  {
    category: "situational",
    question: "What would you do if you were given unclear or contradictory instructions?",
    why_they_ask: "Assesses initiative, communication, and ability to seek clarity professionally.",
    star_hint: "Show you'd ask clarifying questions before wasting time going the wrong direction.",
  },
  {
    category: "situational",
    question: "How would you handle a situation where your work was unfairly criticized in a meeting?",
    why_they_ask: "Tests emotional regulation, professionalism, and constructive response under stress.",
    star_hint: "Stay calm, seek understanding, address privately afterward if needed.",
  },

  // ── TOUGH / TRICKY (8) ──
  {
    category: "tough",
    question: "What is your greatest weakness?",
    why_they_ask: "Tests self-awareness and honesty. They want a real answer, not a disguised strength.",
    star_hint: "Pick a genuine weakness, then focus on what you're actively doing to improve it.",
  },
  {
    category: "tough",
    question: "Why should we hire you over other candidates?",
    why_they_ask: "Evaluates confidence, self-awareness, and ability to articulate unique value.",
    star_hint: "Connect your specific skills/experience to their specific needs. Be concrete, not generic.",
  },
  {
    category: "tough",
    question: "Where do you see yourself in 5 years?",
    why_they_ask: "Checks alignment between your goals and the company's growth path.",
    star_hint: "Show ambition while aligning with the role. Avoid being too specific or too vague.",
  },
  {
    category: "tough",
    question: "Why are you leaving your current position?",
    why_they_ask: "Screens for red flags: negativity, instability, unrealistic expectations.",
    star_hint: "Focus on what you're moving toward, not what you're running from. Never badmouth.",
  },
  {
    category: "tough",
    question: "Tell me about a gap in your resume.",
    why_they_ask: "Tests honesty and how you frame potentially negative situations.",
    star_hint: "Be straightforward. Highlight any learning, growth, or personal development during the gap.",
  },
  {
    category: "tough",
    question: "What salary are you expecting?",
    why_they_ask: "Evaluates research skills, negotiation awareness, and realistic self-assessment.",
    star_hint: "Research market range first. Give a range, not a single number. Deflect to total compensation.",
  },
  {
    category: "tough",
    question: "Why do you want to work here specifically?",
    why_they_ask: "Tests whether you've done research and have genuine interest.",
    star_hint: "Mention specific things: their product, culture, recent news, team structure.",
  },
  {
    category: "tough",
    question: "What would your previous manager say about you?",
    why_they_ask: "Tests self-awareness and consistency between self-perception and others' perception.",
    star_hint: "Be balanced — mention a strength AND a growth area your manager noted.",
  },

  // ── TECHNICAL & CULTURE (6) ──
  {
    category: "technical_culture",
    question: "How do you stay current with industry trends and new technologies?",
    why_they_ask: "Evaluates continuous learning habits and professional development commitment.",
    star_hint: "Be specific: blogs, podcasts, communities, side projects, courses you actually use.",
  },
  {
    category: "technical_culture",
    question: "Describe your ideal work environment.",
    why_they_ask: "Checks culture fit and whether your preferences align with their environment.",
    star_hint: "Research their culture first. Be honest but frame preferences positively.",
  },
  {
    category: "technical_culture",
    question: "How do you approach working with people who have different working styles?",
    why_they_ask: "Assesses flexibility, emotional intelligence, and collaboration skills.",
    star_hint: "Show you adapt your communication style. Give a specific example.",
  },
  {
    category: "technical_culture",
    question: "Walk me through how you would approach solving a complex problem you've never seen before.",
    why_they_ask: "Tests problem-solving methodology, structured thinking, and comfort with ambiguity.",
    star_hint: "Break down, research, prototype, iterate. Show your systematic approach.",
  },
  {
    category: "technical_culture",
    question: "How do you handle working under minimal supervision?",
    why_they_ask: "Evaluates self-direction, accountability, and time management.",
    star_hint: "Show you set your own goals, communicate progress proactively, and ask for help when needed.",
  },
  {
    category: "technical_culture",
    question: "What role do you typically take in team projects?",
    why_they_ask: "Reveals natural leadership style, collaboration preferences, and self-awareness.",
    star_hint: "Be honest about your natural role but show flexibility to adapt based on team needs.",
  },
];
