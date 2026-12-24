"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import SiteHeader from "@/components/site-header";

type Department = { id: string; name: string; slug: string; description: string; icon?: string };
type Doctor = { id: string; name: string; specialization: string; bio?: string; experienceYears?: number; department: string; departmentSlug?: string };

export default function HomePage() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [directoryError, setDirectoryError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/departments", { cache: "no-store" }).then(async response => {
        if (!response.ok) throw new Error("Departments are temporarily unavailable.");
        const payload = await response.json();
        return (payload.data ?? []) as Department[];
      }),
      fetch("/api/doctors", { cache: "no-store" }).then(async response => {
        if (!response.ok) throw new Error("Specialist profiles are temporarily unavailable.");
        const payload = await response.json();
        return (payload.data ?? []) as Doctor[];
      })
    ]).then(([departmentRows, doctorRows]) => {
      if (active) {
        setDepartments(departmentRows);
        setDoctors(doctorRows);
      }
    }).catch(() => {
      if (active) setDirectoryError("Some directory information could not be loaded. You can still sign in or start an appointment request.");
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <>
    <SiteHeader />
    <main id="main">
      <section className="mc-hero">
        <div className="mc-wrap">
          <div className="mc-hero-frame">
            <div className="mc-hero-panel">
              <div className="mc-hero-copy">
                <span className="mc-eyebrow"><span className="mc-eyebrow-dot" />Appointments made simpler</span>
                <h1>Book the care you need, <span>without the runaround.</span></h1>
                <p className="mc-lead">Find a department, choose a specialist, check available appointment times and keep your visits organised in one place.</p>
                <div className="mc-actions">
                  <Link href="/book" className="btn btn-primary">Book an appointment <span aria-hidden="true">→</span></Link>
                  <Link href="#doctors" className="btn btn-quiet">Find a specialist</Link>
                </div>
                <div className="mc-trust-row">
                  <span><strong>{departments.length || "—"}</strong> Departments</span>
                  <span><strong>{doctors.length || "—"}</strong> Specialist profiles</span>
                  <span><strong>One</strong> Appointment history</span>
                </div>
              </div>
              <div className="mc-hero-visual" aria-label="Appointment booking illustration">
                <div className="mc-visual-orbit mc-orbit-one" />
                <div className="mc-visual-orbit mc-orbit-two" />
                <div className="mc-visual-core"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7Z"/><path d="M3.2 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.3"/></svg></div>
                <div className="mc-float-card mc-float-top"><span className="mc-float-icon">✓</span><span><b>Appointment request</b><small>Securely submitted</small></span></div>
                <div className="mc-float-card mc-float-right"><span className="mc-float-icon">◷</span><span><b>Choose a time</b><small>Check live availability</small></span></div>
                <div className="mc-float-card mc-float-bottom"><span className="mc-avatar">MC</span><span><b>Your care, organised</b><small>Appointments in one place</small></span></div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mc-proof">
        <div className="mc-wrap mc-proof-grid">
          <div><strong>01</strong><span>Choose a department and specialist</span></div>
          <div><strong>02</strong><span>See appointment availability</span></div>
          <div><strong>03</strong><span>Submit and track your request</span></div>
          <div><strong>04</strong><span>Receive appointment updates</span></div>
        </div>
      </section>

      <section className="mc-section">
        <div className="mc-wrap">
          <div className="mc-section-heading">
            <div><span className="mc-kicker">A straightforward process</span><h2>How MediCare works</h2><p>From finding the right care team to keeping track of your appointment, the process stays clear at every step.</p></div>
            <Link href="/book" className="mc-text-link">Start booking <span aria-hidden="true">→</span></Link>
          </div>
          <div className="mc-step-grid">
            <article className="mc-step-card"><span className="mc-step-number">01</span><span className="mc-step-icon">⌕</span><h3>Find your specialist</h3><p>Browse departments and available doctor profiles before choosing who to see.</p></article>
            <article className="mc-step-card"><span className="mc-step-number">02</span><span className="mc-step-icon">▦</span><h3>Choose a suitable time</h3><p>Check the available dates and time slots for the specialist you selected.</p></article>
            <article className="mc-step-card"><span className="mc-step-number">03</span><span className="mc-step-icon">✓</span><h3>Manage your visit</h3><p>Review your request, follow its status and receive updates through your account.</p></article>
          </div>
        </div>
      </section>

      <section className="mc-section mc-section-muted" id="departments">
        <div className="mc-wrap">
          <div className="mc-section-heading">
            <div><span className="mc-kicker">Explore care options</span><h2>Browse departments</h2><p>Choose the department that best matches the type of appointment you need.</p></div>
            <Link href="/book" className="mc-text-link">Book a visit <span aria-hidden="true">→</span></Link>
          </div>
          {directoryError && <p className="mc-inline-notice" role="status">{directoryError}</p>}
          {loading ? <div className="mc-loading-grid" aria-label="Loading departments">{[1,2,3,4].map(n=><div className="mc-skeleton" key={n}/>)}</div> :
            departments.length ? <div className="mc-department-grid">{departments.map((department,index)=><Link key={department.id} href={"/book?department="+encodeURIComponent(department.slug)} className="mc-department-card"><span className="mc-dept-icon">{["✚","♡","⌕","✳"][index%4]}</span><span className="mc-dept-count">DEPARTMENT {String(index+1).padStart(2,"0")}</span><h3>{department.name}</h3><p>{department.description || "Explore appointment options and available specialists."}</p><span className="mc-card-link">Explore department <b aria-hidden="true">↗</b></span></Link>)}</div> :
            <div className="mc-empty"><h3>Department directory is being prepared</h3><p>Please check again shortly or sign in to manage an existing appointment.</p><Link href="/login" className="btn btn-quiet">Sign in</Link></div>}
        </div>
      </section>

      <section className="mc-section" id="doctors">
        <div className="mc-wrap">
          <div className="mc-section-heading">
            <div><span className="mc-kicker">Meet the care team</span><h2>Find a specialist</h2><p>Explore the doctor profiles currently available in the MediCare directory.</p></div>
            <Link href="/book" className="mc-text-link">View booking options <span aria-hidden="true">→</span></Link>
          </div>
          {doctors.length ? <div className="mc-doctor-grid">{doctors.slice(0,6).map(doctor=><article key={doctor.id} className="mc-doctor-card"><div className="mc-doctor-head"><span className="mc-doctor-avatar">{doctor.name.split(" ").map(part=>part[0]).slice(0,2).join("").toUpperCase()}</span><span className="mc-doctor-verified">Directory profile</span></div><h3>{doctor.name}</h3><p className="mc-doctor-specialty">{doctor.specialization}</p><p className="mc-doctor-bio">{doctor.bio || doctor.department}</p><div className="mc-doctor-meta"><span>{doctor.department}</span>{doctor.experienceYears ? <span>{doctor.experienceYears} years' experience</span> : null}</div><Link href={"/book?doctor="+encodeURIComponent(doctor.id)} className="btn btn-secondary mc-doctor-cta">Book with this specialist <span aria-hidden="true">→</span></Link></article>)}</div> :
            <div className="mc-empty"><h3>Specialist profiles will appear here</h3><p>There are no public doctor profiles to display right now.</p></div>}
        </div>
      </section>

      <section className="mc-final-cta">
        <div className="mc-wrap mc-final-inner"><div><span className="mc-kicker mc-kicker-light">Your next step</span><h2>Make your next appointment easier.</h2><p>Create a patient account to request visits and manage your appointment history.</p></div><div className="mc-actions"><Link href="/register" className="btn mc-cta-white">Create patient account <span aria-hidden="true">→</span></Link><Link href="/login" className="mc-cta-link">Already registered? Sign in</Link></div></div>
      </section>
    </main>
    <footer className="mc-footer"><div className="mc-wrap mc-footer-inner"><Link href="/" className="mc-footer-brand">Medi<span>Care</span></Link><p>Appointment coordination made clearer. MediCare is not an emergency medical service.</p><div><Link href="/privacy">Privacy notice</Link><span>© {new Date().getFullYear()} MediCare</span></div></div></footer>
  </>;
}
