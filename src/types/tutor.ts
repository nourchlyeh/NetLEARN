export type TeachingLanguage = "fr" | "darija";
export type TopicId = "osi" | "switch-hub" | "tcp-udp" | "encapsulation";
export type Message = { id: string; role: "student" | "tutor"; text: string };
export type PreviewLesson = {
  id: TopicId;
  title: string;
  prompt: string;
  explanation: Record<TeachingLanguage, string>;
  definition: string;
  example: Record<TeachingLanguage, string>;
  simpler: Record<TeachingLanguage, string>;
};
