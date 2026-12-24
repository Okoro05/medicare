import PatientShell from "@/components/patient-shell";

export default function PatientAreaLayout({ children }: { children: React.ReactNode }) {
  return <PatientShell>{children}</PatientShell>;
}
