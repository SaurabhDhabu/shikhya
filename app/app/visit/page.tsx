import type { Metadata } from "next";
import Footer from "@/components/Footer";
import VisitClient from "./VisitClient";

export const metadata: Metadata = {
  title: "ASHA home visit checklist · Shikhya",
  description:
    "Danger-sign checklist for ASHA home visits in Odia and English: pregnancy, newborn and sick child. Rule-based, runs on the phone, stores nothing.",
};

export default function VisitPage() {
  return (
    <>
      <VisitClient />
      <Footer />
    </>
  );
}
