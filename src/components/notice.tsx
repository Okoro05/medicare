export default function Notice({message,tone="info"}:{message:string;tone?:"info"|"success"|"error"}) {
 const styles={info:"border-sky-200 bg-sky-50 text-sky-900",success:"border-emerald-200 bg-emerald-50 text-emerald-900",error:"border-red-200 bg-red-50 text-red-900"};
 return <p role="status" className={"rounded-xl border px-4 py-3 text-sm "+styles[tone]}>{message}</p>;
}