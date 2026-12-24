import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "MediCare | Healthcare Appointment Platform",
    template: "%s | MediCare"
  },
  description: "Find a specialist, request an appointment and manage your healthcare visits through MediCare.",
  applicationName: "MediCare",
  robots: { index: false, follow: false }
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
