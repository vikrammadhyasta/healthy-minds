import { User, Brain, BrainCircuit, Smartphone, MessageSquareHeart, type LucideIcon } from "lucide-react";

export type SectionTint = "blue" | "green" | "purple" | "orange" | "pink";

export interface StudySection {
  id: string;
  number: number;
  title: string;
  icon: LucideIcon;
  tint: SectionTint;
  optional?: boolean;
  placeholder: string;
}

/** Single source of truth for study sections. Question steppers will plug in per id later. */
export const SECTIONS: StudySection[] = [
  { id: "participant-info", number: 1, title: "Participant Information", icon: User, tint: "blue", placeholder: "Participant Information — Coming in next step" },
  { id: "mental-health", number: 2, title: "Mental Health Assessment", icon: BrainCircuit, tint: "green", placeholder: "Mental Health Assessment — Coming in next step" },
  { id: "thinking-memory", number: 3, title: "Thinking and Memory", icon: Brain, tint: "purple", optional: true, placeholder: "No questions added yet for Thinking and Memory. You can skip this section for now and return to the Main Menu." },
  { id: "digital-literacy", number: 4, title: "Technology Use and Digital Literacy", icon: Smartphone, tint: "orange", placeholder: "Technology Use and Digital Literacy — Coming in next step" },
  { id: "app-feedback", number: 5, title: "App Feedback", icon: MessageSquareHeart, tint: "pink", placeholder: "App Feedback — Coming in next step" },
];

export const getSection = (id: string) => SECTIONS.find((s) => s.id === id);

export const TINT_CLASSES: Record<SectionTint, { bg: string; icon: string }> = {
  blue: { bg: "bg-tint-blue", icon: "text-tint-blue-strong" },
  green: { bg: "bg-tint-green", icon: "text-tint-green-strong" },
  purple: { bg: "bg-tint-purple", icon: "text-tint-purple-strong" },
  orange: { bg: "bg-tint-orange", icon: "text-tint-orange-strong" },
  pink: { bg: "bg-tint-pink", icon: "text-tint-pink-strong" },
};
