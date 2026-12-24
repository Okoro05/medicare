import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        brand: { 50:"#eff8ff",100:"#dbeefe",200:"#bfe0fb",500:"#1686c8",600:"#0873b3",700:"#075d91",800:"#0a4a72",900:"#0d2c45" },
        accent: { 50:"#effcfa",100:"#ccf7f0",500:"#14b8a6",700:"#0f766e" },
        ink: { 900:"#142b3d",700:"#23445b",600:"#4a6275",500:"#5b7284" },
        success: { fg:"#166534",bg:"#ecfdf3",line:"#bbf7d0" },
        warning: { fg:"#92400e",bg:"#fffbeb",line:"#fde68a" },
        danger: { fg:"#b91c1c",bg:"#fef2f2",line:"#fecaca" },
        info: { fg:"#075d91",bg:"#eff8ff",line:"#bfe0fb" },
        workspace: { patient:"#0f766e",doctor:"#0873b3",nurse:"#5b4fc7",receptionist:"#9a5b0b",clinicAdmin:"#0d2c45",superAdmin:"#3b2a5f" },
        support:"#0d2c45"
      },
      borderRadius: { sm:"8px",md:"10px",lg:"14px",xl:"18px" },
      boxShadow: { soft:"0 12px 40px rgba(15,42,65,.08)",card:"0 12px 40px rgba(15,42,65,.06)",raised:"0 16px 36px rgba(15,42,65,.10)" },
      fontFamily: { sans:["Inter","system-ui","-apple-system","Segoe UI","Roboto","Arial","sans-serif"] },
      transitionDuration: { fast:"160ms",medium:"240ms",slow:"520ms" }
    }
  },
  plugins: []
};

export default config;
