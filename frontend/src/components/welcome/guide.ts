/**
 * What the robot on the welcome page can talk about. Visitors never type: each
 * step is one message and a few choices, and the choice decides the next step.
 */
export interface Choice {
  label: string;
  /** The step this leads to... */
  to?: string;
  /** ...or a place to go: a part of this page (#try) or another page. */
  href?: string;
}

interface Step {
  say: string;
  choices: Choice[];
}

const TRY: Choice = { label: "Let me try a question", href: "#try" };
const JOIN: Choice = { label: "Create my account", href: "/signup-individual" };

export const GUIDE: Record<string, Step> = {
  start: {
    say: "Hi! I am the learning buddy here. Who am I talking to?",
    choices: [
      { label: "A student", to: "student" },
      { label: "A parent", to: "parent" },
      { label: "A teacher", to: "teacher" },
      { label: "Someone from a school", to: "school" },
    ],
  },

  student: {
    say: "Good to meet you! What is getting in your way right now?",
    choices: [
      { label: "I keep making the same mistakes", to: "mistakes" },
      { label: "A chapter feels too hard", to: "hard" },
      { label: "I only have a few minutes", to: "short" },
      { label: "My exam is close", to: "exam" },
    ],
  },
  mistakes: {
    say: "Then you will like this. Every question you miss waits for you, and it leaves the list only when you get it right twice in a row.",
    choices: [
      { label: "What if I still do not get it?", to: "stuck" },
      { label: "How do I know I am improving?", to: "progress" },
      TRY,
    ],
  },
  hard: {
    say: "Start small. Open the chapter's mind map, play with a simulation if it has one, then try ten questions. Missing some is part of it.",
    choices: [
      { label: "What happens to the ones I miss?", to: "mistakes" },
      { label: "What if I still do not get it?", to: "stuck" },
      TRY,
    ],
  },
  short: {
    say: "A few minutes is plenty. Take a three-minute speedrun, one surprise question or a deck of flashcards. Then come back tomorrow.",
    choices: [
      { label: "How do I know I am improving?", to: "progress" },
      { label: "Is my class here?", to: "classes" },
      TRY,
    ],
  },
  exam: {
    say: "Mix several chapters into one quiz and race the clock, like the real thing. Your report card then points to the chapter to practise next.",
    choices: [
      { label: "What happens to the ones I miss?", to: "mistakes" },
      { label: "Is my class here?", to: "classes" },
      TRY,
    ],
  },
  stuck: {
    say: "After a quiz, ask any question for more detail, an analogy or a worked example. There is an AI tutor too, switched on learner by learner.",
    choices: [
      { label: "How do I know I am improving?", to: "progress" },
      { label: "Is my class here?", to: "classes" },
      TRY,
    ],
  },
  progress: {
    say: "Look at your target. The rings fill as you master each goal, and the centre lights up when the chapter is yours.",
    choices: [{ label: "Is my class here?", to: "classes" }, TRY, JOIN],
  },
  classes: {
    say: "Today I can help with CBSE Classes 6 and 10, and NIOS Classes 10 and 12. Some chapters are fuller than others, and more are coming.",
    choices: [TRY, JOIN],
  },

  parent: {
    say: "Welcome! What would you most like to know?",
    choices: [
      { label: "How is my child really doing?", to: "doing" },
      { label: "Will this add more pressure?", to: "pressure" },
      { label: "How can I help from home?", to: "help" },
    ],
  },
  doing: {
    say: "You would see how often they practise, what is going well and what is still growing. It is about the effort as much as the marks.",
    choices: [
      { label: "Will this add more pressure?", to: "pressure" },
      { label: "How do I join?", to: "parentJoin" },
      { label: "Show me the parent screen", href: "#who" },
    ],
  },
  pressure: {
    say: "We work hard to avoid it. A wrong answer means “not yet”, turning up earns a stamp, and after twenty minutes I suggest a break.",
    choices: [
      { label: "How can I help from home?", to: "help" },
      { label: "How do I join?", to: "parentJoin" },
    ],
  },
  help: {
    say: "Send a short note, like “Proud of you, keep going!” It shows up on your child's home page the next time they open it.",
    choices: [
      { label: "How is my child really doing?", to: "doing" },
      { label: "How do I join?", to: "parentJoin" },
    ],
  },
  parentJoin: {
    say: "Your child makes an invite code in their settings and gives it to you. That code links the two of you. Do you have one?",
    choices: [
      { label: "Yes, I have a code", href: "/signup-parent" },
      { label: "Not yet. My child needs an account", href: "/signup-individual" },
    ],
  },

  teacher: {
    say: "Welcome! What takes up most of your time?",
    choices: [
      { label: "Finding out who needs help", to: "whoNeedsHelp" },
      { label: "Making quizzes", to: "quizzes" },
      { label: "Preparing lessons", to: "lessons" },
    ],
  },
  whoNeedsHelp: {
    say: "Your home page lists the students who need support, and a colour map shows how the class is doing on every learning goal.",
    choices: [
      { label: "What about making quizzes?", to: "quizzes" },
      { label: "How do I join?", to: "teacherJoin" },
      { label: "Show me the teacher screen", href: "#who" },
    ],
  },
  quizzes: {
    say: "Pick the class, the chapter, how many questions and how hard. They come from an approved bank, and students see nothing until you publish.",
    choices: [
      { label: "Who in my class needs help?", to: "whoNeedsHelp" },
      { label: "How do I join?", to: "teacherJoin" },
    ],
  },
  lessons: {
    say: "The content library keeps worksheets, diagrams, slides and lesson plans by class and chapter. Some chapters have more than others.",
    choices: [
      { label: "What about making quizzes?", to: "quizzes" },
      { label: "How do I join?", to: "teacherJoin" },
    ],
  },
  teacherJoin: {
    say: "Your school adds you and gives you a sign-in. Is your school already here?",
    choices: [
      { label: "Yes, take me to sign in", href: "/login" },
      { label: "No, how does a school start?", to: "schoolStart" },
    ],
  },

  school: {
    say: "Welcome! What would you like to know first?",
    choices: [
      { label: "How do we start?", to: "schoolStart" },
      { label: "Can we follow every class?", to: "schoolReport" },
      { label: "What do our students get?", to: "schoolStudents" },
    ],
  },
  schoolStart: {
    say: "Create your school, then add your classes, teachers and students. It is all on one page called Manage school.",
    choices: [
      { label: "Can we follow every class?", to: "schoolReport" },
      { label: "What do our students get?", to: "schoolStudents" },
      { label: "Set up our school", href: "/signup-school" },
    ],
  },
  schoolReport: {
    say: "Yes. The school report shows who is doing well in each class and who needs support, so you can step in early.",
    choices: [
      { label: "What do our students get?", to: "schoolStudents" },
      { label: "Show me the school screen", href: "#who" },
      { label: "Set up our school", href: "/signup-school" },
    ],
  },
  schoolStudents: {
    say: "A home page with one clear next step, quizzes, flashcards and simulations, and a list of missed questions to win back.",
    choices: [
      { label: "How do we start?", to: "schoolStart" },
      { label: "Set up our school", href: "/signup-school" },
    ],
  },
};
