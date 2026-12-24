import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";

type Tone = "brand" | "success" | "warning" | "danger" | "info" | "neutral";
const badgeTone: Record<Tone,string> = {
  brand:"border-brand-200 bg-brand-50 text-brand-700",
  success:"border-emerald-200 bg-emerald-50 text-emerald-800",
  warning:"border-amber-200 bg-amber-50 text-amber-800",
  danger:"border-red-200 bg-red-50 text-red-800",
  info:"border-sky-200 bg-sky-50 text-sky-800",
  neutral:"border-slate-200 bg-slate-50 text-slate-700"
};

export function Button({variant="primary",className="",...props}:ButtonHTMLAttributes<HTMLButtonElement>&{variant?:"primary"|"secondary"|"quiet"|"danger"}) {
  const styles = {
    primary:"bg-brand-700 text-white shadow-sm hover:bg-brand-800 focus-visible:ring-brand-500",
    secondary:"border border-brand-200 bg-brand-50 text-brand-800 hover:bg-brand-100",
    quiet:"border border-slate-200 bg-white text-slate-700 hover:bg-slate-50",
    danger:"bg-red-700 text-white hover:bg-red-800"
  };
  return <button className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] px-4 py-2.5 text-sm font-semibold transition duration-fast focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${styles[variant]} ${className}`} {...props}/>;
}

export function Badge({children,tone="neutral",className=""}:{children:ReactNode;tone?:Tone;className?:string}) {
  return <span className={`inline-flex min-h-6 items-center rounded-full border px-2.5 py-1 text-xs font-semibold ${badgeTone[tone]} ${className}`}>{children}</span>;
}

export function Card({children,className="",as:Tag="section"}:{children:ReactNode;className?:string;as?:"section"|"article"|"div"}) {
  return <Tag className={`rounded-[18px] border border-slate-200/80 bg-white p-5 shadow-card sm:p-6 ${className}`}>{children}</Tag>;
}

export function PageHeader({eyebrow,title,description,actions}:{eyebrow?:string;title:string;description?:string;actions?:ReactNode}) {
  return <header className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
    <div className="min-w-0">{eyebrow&&<p className="mb-2 text-[11px] font-bold uppercase tracking-[.16em] text-accent-700">{eyebrow}</p>}
      <h1 className="text-2xl font-bold tracking-tight text-ink-900 sm:text-[32px] sm:leading-10">{title}</h1>
      {description&&<p className="mt-2 max-w-3xl text-sm leading-6 text-ink-600">{description}</p>}
    </div>{actions&&<div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
  </header>;
}

export function Field({label,error,hint,className="",...props}:InputHTMLAttributes<HTMLInputElement>&{label:string;error?:string;hint?:string}) {
  const id=props.id ?? props.name;
  return <div className={`grid gap-1.5 ${className}`}><label htmlFor={id} className="text-sm font-semibold text-ink-700">{label}{props.required&&<span className="ml-1 text-red-600" aria-hidden="true">*</span>}</label>
    <input {...props} id={id} aria-invalid={Boolean(error)||props["aria-invalid"]} className={`min-h-11 w-full rounded-[10px] border bg-white px-3.5 py-2.5 text-base text-ink-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100 sm:text-sm ${error?"border-red-400":"border-slate-300"} ${props.className??""}`}/>
    {error?<p className="text-xs text-red-700" role="alert">{error}</p>:hint?<p className="text-xs text-ink-500">{hint}</p>:null}
  </div>;
}

export function SelectField({label,className="",children,...props}:SelectHTMLAttributes<HTMLSelectElement>&{label:string;children:ReactNode}) {
  const id=props.id??props.name;
  return <div className={`grid gap-1.5 ${className}`}><label htmlFor={id} className="text-sm font-semibold text-ink-700">{label}</label>
    <select {...props} id={id} className="min-h-11 w-full rounded-[10px] border border-slate-300 bg-white px-3.5 py-2.5 text-base text-ink-900 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100 sm:text-sm">{children}</select>
  </div>;
}

export function TextAreaField({label,className="",...props}:TextareaHTMLAttributes<HTMLTextAreaElement>&{label:string}) {
  const id=props.id??props.name;
  return <div className={`grid gap-1.5 ${className}`}><label htmlFor={id} className="text-sm font-semibold text-ink-700">{label}</label>
    <textarea {...props} id={id} className="min-h-28 w-full resize-y rounded-[10px] border border-slate-300 bg-white px-3.5 py-2.5 text-base text-ink-900 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100 sm:text-sm"/>
  </div>;
}

export function EmptyState({title,description,action}:{title:string;description:string;action?:ReactNode}) {
  return <div className="rounded-[14px] border border-dashed border-slate-300 bg-slate-50/70 px-5 py-12 text-center">
    <div aria-hidden="true" className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-xl text-brand-700">✦</div>
    <h3 className="mt-4 text-base font-semibold text-ink-900">{title}</h3><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-ink-600">{description}</p>
    {action&&<div className="mt-5 flex justify-center">{action}</div>}
  </div>;
}

export function Skeleton({className=""}:{className?:string}) {
  return <div aria-hidden="true" className={`animate-pulse rounded-lg bg-slate-200/80 ${className}`}/>;
}

export function Banner({children,tone="info"}:{children:ReactNode;tone?:Exclude<Tone,"brand"|"neutral">}) {
  const styles={success:"border-emerald-200 bg-emerald-50 text-emerald-900",warning:"border-amber-200 bg-amber-50 text-amber-900",danger:"border-red-200 bg-red-50 text-red-900",info:"border-sky-200 bg-sky-50 text-sky-900"};
  return <div role="status" className={`rounded-xl border px-4 py-3 text-sm leading-6 ${styles[tone]}`}>{children}</div>;
}
