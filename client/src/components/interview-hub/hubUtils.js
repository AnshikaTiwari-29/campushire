import {
  BookOpen,
  Building2,
  Calculator,
  ClipboardCheck,
  Code2,
  Cpu,
  FileText,
  HelpCircle,
  MessagesSquare,
  UserCheck,
} from "lucide-react";

const ICON_MAP = {
  FileText,
  Cpu,
  Calculator,
  Code2,
  UserCheck,
  HelpCircle,
  Building2,
  MessagesSquare,
  ClipboardCheck,
  BookOpen,
};

export function getCategoryIcon(iconName) {
  return ICON_MAP[iconName] || BookOpen;
}

export function getDifficultyBadgeClass(difficulty) {
  const norm = String(difficulty || "").toLowerCase();
  if (norm === "advanced") return "hub-badge advanced";
  if (norm === "intermediate") return "hub-badge intermediate";
  return "hub-badge beginner";
}

export const CATEGORY_LABELS = {
  resume: "Resume & Portfolio",
  "core-cs": "Core CS Subjects",
  aptitude: "Aptitude & Reasoning",
  coding: "Coding Interview Prep",
  hr: "HR Interview Prep",
  "technical-qa": "Technical Q&A",
  company: "Company Preparation",
  gd: "GD & Communication",
  "mock-test": "Mock & Practice Tests",
  interview: "Interview Preparation",
  experience: "Placement Experiences",
};

export function formatCategoryLabel(slug) {
  return CATEGORY_LABELS[slug] || slug;
}
