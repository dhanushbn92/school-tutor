/** The five questions a visitor can try on the welcome page, one per subject. */
export interface SampleQuestion {
  subject: string;
  text: string;
  /** Set when the question is not in English, so it is read out correctly. */
  lang?: string;
  options: string[];
  answer: string;
  why: string;
}

export const SAMPLE_QUESTIONS: SampleQuestion[] = [
  {
    subject: "Science",
    text: "Which gas do plants take in to make their food?",
    options: ["Oxygen", "Nitrogen", "Carbon dioxide", "Hydrogen"],
    answer: "Carbon dioxide",
    why: "Leaves use sunlight to turn carbon dioxide and water into sugar.",
  },
  {
    subject: "Mathematics",
    text: "What is 15% of 200?",
    options: ["15", "20", "30", "35"],
    answer: "30",
    why: "15% means 15 in every 100, and 200 has two hundreds.",
  },
  {
    subject: "Hindi",
    text: "‘आकाश’ का पर्यायवाची शब्द कौन-सा है?",
    lang: "hi",
    options: ["जल", "नभ", "अग्नि", "वृक्ष"],
    answer: "नभ",
    why: "नभ और आकाश, दोनों का अर्थ आसमान है।",
  },
  {
    subject: "Social Science",
    text: "Which line divides the Earth into its northern and southern halves?",
    options: ["Prime Meridian", "Tropic of Cancer", "Arctic Circle", "Equator"],
    answer: "Equator",
    why: "The Equator sits at 0° latitude, the same distance from both poles.",
  },
  {
    subject: "English",
    text: "Which sentence is correct?",
    options: ["She go to school.", "She goes to school.", "She going to school.", "She gone to school."],
    answer: "She goes to school.",
    why: "With he, she or it, the verb takes an -s in the simple present.",
  },
];
