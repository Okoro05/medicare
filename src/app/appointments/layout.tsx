import PatientShell from "@/components/patient-shell";

export default function AppointmentsLayout({children}:{children:React.ReactNode}) {
  return <PatientShell>{children}</PatientShell>;
}
