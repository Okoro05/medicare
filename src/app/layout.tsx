import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MediCare | Patient Appointments",
  description: "Find a specialist, book an appointment and manage your visits with MediCare."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}