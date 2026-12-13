import type { Metadata } from "next";
import AskClient from "./AskClient";

export const metadata: Metadata = { title: "Ask a doubt · Shikhya" };

export default async function AskPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" ? sp.q.trim().slice(0, 1000) : "";
  const compare = sp.compare === "1";
  // key: a new ?q= link remounts the client so it pre-fills and runs again.
  return <AskClient key={`${q}|${compare}`} initialQuestion={q} autoCompare={compare} />;
}
