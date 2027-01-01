import type { Metadata } from "next";
import { editor } from "@/content/en/editor";
import { victusWorks } from "@/data/facilities/victus-works";
import { Editor } from "@/features/facility/editor/editor";

export const metadata: Metadata = { title: editor.title, description: editor.description, robots: { index: false, follow: false } };

export default function EditorPage() {
  return <Editor facility={victusWorks} />;
}
