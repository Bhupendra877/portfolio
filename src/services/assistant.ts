import { profile } from "@/data/profile";
import { projects } from "@/data/projects";
import { milestones } from "@/data/experience";
import { skillGroups } from "@/data/skills";

/**
 * Local, rule-based portfolio assistant that only answers from structured data.
 * To use a real LLM: replace `askAssistant` with a fetch to your own server route
 * (e.g. app/api/chat/route.ts) that holds the API key. NEVER put keys in frontend code.
 */
/** Buttons shown under a reply: jump to a section, open a project, copy a value or open a link. */
export type ChatAction =
  | { kind: "section"; label: string; id: string }
  | { kind: "project"; label: string; id: string }
  | { kind: "copy"; label: string; value: string }
  | { kind: "link"; label: string; href: string };
export type ChatMessage = { role: "user" | "assistant"; text: string; actions?: ChatAction[] };
export type Reply = { text: string; actions?: ChatAction[] };

const go = (id: string, label: string): ChatAction => ({ kind: "section", id, label });
const copyEmail = (): ChatAction => ({ kind: "copy", label: "Copy email", value: profile.email });
const openProject = (p: { id: string; title: string }): ChatAction => ({ kind: "project", id: p.id, label: `Open ${p.title}` });

export const welcome = {
  title: `Get to know ${profile.firstName}’s work.`,
  placeholder: `Ask about ${profile.firstName}…`,
  suggestions: ["What are your skills?", "Show me your projects", "Where have you worked?", "How can I get in touch?"],
};

const has = (q: string, ...w: string[]) => w.some((x) => q.includes(x));
/** Whole-word match, so "hi" doesn't fire on "this" or "hiring". */
const word = (words: string[], ...w: string[]) => {
  const line = ` ${words.join(" ")} `;
  return w.some((x) => line.includes(` ${x} `));
};
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)];

const GREETINGS = ["hi", "hii", "hiii", "hello", "helo", "hey", "heyy", "yo", "hola", "namaste", "namaskar", "sup", "hlo", "good morning", "good afternoon", "good evening"];
const topics = "skills, projects, experience, education or how to get in touch";

function timeGreeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

/** Common English and Hindi/Hinglish abuse, matched as whole words only (so "class" or "assistant" never trigger it). */
const BAD_WORDS = [
  "fuck", "fucking", "fucker", "fck", "fuk", "shit", "bitch", "bastard", "asshole", "ass", "dick", "cunt", "slut", "whore", "motherfucker", "mf", "wtf", "stfu",
  "chutiya", "chutiye", "chutia", "chu", "bc", "mc", "bsdk", "bhosdike", "bhosdi", "bhosda", "madarchod", "behenchod", "bhenchod", "benchod", "gandu", "gaand", "gand",
  "lauda", "lavda", "lawda", "lode", "lund", "randi", "harami", "haramkhor", "kutta", "kutte", "kamina", "kamine", "saala", "saale", "tatti", "jhatu", "betichod",
];
const isAbusive = (words: string[]) => words.some((w) => BAD_WORDS.includes(w));

/** Small talk: greetings, thanks, goodbyes and questions about the assistant itself. */
function smallTalk(q: string, words: string[]): string | null {
  const short = words.length <= 4;
  if (short && word(words, ...GREETINGS)) {
    return pick([
      `Hi there! 👋 I'm ${profile.firstName}'s assistant. Ask me about ${profile.firstName}'s ${topics}.`,
      `${timeGreeting()}! Welcome to ${profile.firstName}'s portfolio. What would you like to know: ${topics}?`,
      `Hey! Good to see you here. I can tell you about ${profile.firstName}'s ${topics}. Where shall we start?`,
    ]);
  }
  if (has(q, "how are you", "how r u", "how are u", "how's it going", "hows it going", "kaise ho", "kya haal", "kaisa hai", "whats up", "what's up", "wassup")) {
    return pick([
      `Doing great, thanks for asking! 😊 How can I help you get to know ${profile.firstName}'s work?`,
      `All good here, and happy you stopped by. Want a quick look at ${profile.firstName}'s projects or skills?`,
    ]);
  }
  if (word(words, "thanks", "thank", "thx", "ty", "shukriya", "dhanyawad", "dhanyavad")) {
    return pick([
      "You're welcome! Anything else you'd like to know?",
      `Happy to help! If you'd like to reach ${profile.firstName} directly, just ask how to get in touch.`,
      "Anytime! 🙌",
    ]);
  }
  if (word(words, "bye", "goodbye", "cya", "tata", "alvida") || has(q, "see you", "good night")) {
    return pick([
      `Bye! Thanks for visiting ${profile.firstName}'s portfolio. 👋`,
      `Take care! ${profile.firstName}'s inbox is always open: ${profile.email}`,
    ]);
  }
  if (short && word(words, "ok", "okay", "cool", "nice", "great", "awesome", "wow", "good", "amazing", "perfect", "hmm")) {
    return pick(["Glad you think so! 😄 Want to see the projects next?", `Great! Ask me anything else about ${profile.firstName}.`]);
  }
  if (word(words, "who are you", "your name", "are you a bot", "are you ai", "are you real", "tum kaun", "aap kaun") || (short && word(words, "what are you"))) {
    return `I'm ${profile.firstName}'s portfolio assistant. I answer from what's on this site: ${topics}.`;
  }
  if (word(words, "help", "menu", "options") || has(q, "what can you do", "what can i ask")) {
    return `You can ask me things like:\n• What are your skills?\n• Show me your projects\n• Where have you worked?\n• What did you study?\n• How can I get in touch?`;
  }
  return null;
}

function localAnswer(raw: string): Reply {
  const q = raw.toLowerCase().trim();
  const words = q.match(/[a-z']+/g) ?? [];
  if (isAbusive(words)) return { text: "jana la*de" };
  const chat = smallTalk(q, words);
  if (chat) return { text: chat };
  // "hi, what are your skills?" -> greet, then answer
  const hello = word(words.slice(0, 2), ...GREETINGS) ? "Hi! " : "";
  const r = (text: string, ...actions: ChatAction[]): Reply => ({ text: hello + text, actions });

  if (has(q, "where", "location", "based", "city", "live")) {
    return r(`${profile.firstName} is based in ${profile.location}.`, go("contact", "Get in touch"));
  }
  if (has(q, "current", "currently", "right now", "nowadays", "present")) {
    const c = profile.currentEmployment;
    return r(`${profile.firstName} is currently a ${c.role} at ${c.company} (since ${c.since}).`, go("experience", "See experience"));
  }
  if (has(q, "resume", "cv")) {
    return r(`There's no résumé download on this site, but you can request one at ${profile.email}.`, copyEmail(), { kind: "link", label: "Email now", href: `mailto:${profile.email}?subject=${encodeURIComponent("Résumé request")}` });
  }
  if (has(q, "available", "availability", "open to", "freelance", "hiring", "opportunit")) {
    return r(`For roles, freelance work or collaborations, the best way is to email ${profile.email} or use the contact form on this page.`, go("contact", "Open contact form"), copyEmail());
  }
  if (has(q, "skill", "stack", "tech", "tool", "language", "know")) {
    return r(skillGroups.map((g) => `${g.title}: ${g.skills.map((s) => s.name).join(", ")}`).join("\n"), go("skills", "Go to Skills"));
  }
  if (has(q, "project", "built", "build", "portfolio", "work on")) {
    const hit = projects.find((p) => q.includes(p.title.toLowerCase()) || q.includes(p.id));
    if (hit) {
      const links: ChatAction[] = [];
      if (hit.links.demo) links.push({ kind: "link", label: "Live demo", href: hit.links.demo });
      if (hit.links.github) links.push({ kind: "link", label: "GitHub", href: hit.links.github });
      return r(`${hit.title} — ${hit.tagline} Stack: ${hit.stack.join(", ")}.`, openProject(hit), ...links);
    }
    return r(`Featured projects: ${projects.map((p) => p.title).join(", ")}. Ask about any of them by name, or open one below.`, ...projects.map(openProject), go("projects", "Go to Projects"));
  }
  if (has(q, "experience", "job", "career", "worked", "work history", "employ", "role", "company")) {
    return r(milestones.filter((m) => m.type === "work").map((m) => `${m.range}: ${m.title} at ${m.org}`).join("\n"), go("experience", "Go to Experience"));
  }
  if (has(q, "educat", "study", "degree", "universit", "school", "qualif", "cgpa", "marks")) {
    return r(profile.education.map((e) => `${e.range}: ${e.qualification}, ${e.institution} (${e.note})`).join("\n"), go("about", "Go to About"));
  }
  if (has(q, "achiev", "dsa", "leetcode", "hackathon", "certif")) {
    return r(profile.highlights.join("\n"), go("skills", "Go to Skills"));
  }
  if (has(q, "contact", "email", "reach", "touch", "hire", "linkedin", "github", "instagram")) {
    return r(
      `Email: ${profile.email}\nGitHub: ${profile.githubUrl}\nLinkedIn: ${profile.socials[0].href}\nOr use the contact form further down the page.`,
      go("contact", "Open contact form"), copyEmail(),
      { kind: "link", label: "LinkedIn", href: profile.socials[0].href }, { kind: "link", label: "GitHub", href: profile.githubUrl },
    );
  }
  if (has(q, "who", "about", "yourself", "intro", "tell me")) {
    return r(`${profile.name} is a ${profile.designation}. ${profile.summary}`, go("about", "Go to About"), go("projects", "See projects"));
  }
  return { text: pick([
    `Hmm, I'm not sure about that one. I can only answer from this portfolio: ${topics}.`,
    `I don't have that on this site, sorry! Try asking about ${profile.firstName}'s ${topics}.`,
  ]) };
}

export async function askAssistant(question: string, _history: ChatMessage[] = []): Promise<Reply> {
  await new Promise((r) => setTimeout(r, 650 + Math.random() * 550)); // "thinking" time before the reply streams in; swap for a network call later
  return localAnswer(question);
}
