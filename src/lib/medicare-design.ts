export const medicareDesign = {
  colors: {
    brand: { 50:"#eff8ff",100:"#dbeefe",200:"#bfe0fb",500:"#1686c8",600:"#0873b3",700:"#075d91",800:"#0a4a72",900:"#0d2c45" },
    accent: { 50:"#effcfa",100:"#ccf7f0",500:"#14b8a6",700:"#0f766e" },
    ink: { 900:"#142b3d",700:"#23445b",600:"#4a6275",500:"#5b7284" },
    success: { fg:"#166534",bg:"#ecfdf3",line:"#bbf7d0" },
    warning: { fg:"#92400e",bg:"#fffbeb",line:"#fde68a" },
    danger: { fg:"#b91c1c",bg:"#fef2f2",line:"#fecaca" },
    info: { fg:"#075d91",bg:"#eff8ff",line:"#bfe0fb" },
    workspace: { patient:"#0f766e",doctor:"#0873b3",nurse:"#5b4fc7",receptionist:"#9a5b0b",clinicAdmin:"#0d2c45",superAdmin:"#3b2a5f" }
  },
  radius: { sm:"8px",md:"10px",lg:"14px",xl:"18px" },
  motion: { fast:"160ms",medium:"240ms",slow:"520ms" },
  layout: { contentMax:"1280px", mobileMargin:"16px", tabletMargin:"24px", desktopMargin:"32px" }
} as const;

export type WorkspaceKey = "patient" | "doctor" | "receptionist" | "clinic-admin" | "super-admin";
export type WorkspaceNavItem = { label:string; href:string; icon:string; group:string; description?:string };

export const workspaceNavigation: Record<WorkspaceKey, WorkspaceNavItem[]> = {
  patient: [
    {group:"Home",label:"Dashboard",href:"/patient",icon:"layout-dashboard"},
    {group:"Care",label:"Book an appointment",href:"/book",icon:"calendar-plus"},
    {group:"Care",label:"Upcoming appointments",href:"/appointments",icon:"calendar-check"},
    {group:"Care",label:"Appointment history",href:"/appointments?view=history",icon:"history"},
    {group:"Discover",label:"Find a doctor",href:"/#doctors",icon:"stethoscope"},
    {group:"Account",label:"Notifications",href:"/notifications",icon:"bell"}
  ],
  doctor: [
    {group:"Clinical day",label:"Appointments",href:"/admin/appointments",icon:"calendar-check"},
    {group:"Clinical day",label:"Notifications",href:"/notifications",icon:"bell"}
  ],
  receptionist: [
    {group:"Front desk",label:"Overview",href:"/admin",icon:"layout-dashboard"},
    {group:"Front desk",label:"Appointments",href:"/admin/appointments",icon:"calendar-check"},
    {group:"Front desk",label:"Patient lookup",href:"/admin/patients",icon:"search"},
    {group:"Front desk",label:"Notifications",href:"/notifications",icon:"bell"}
  ],
  "clinic-admin": [
    {group:"Overview",label:"Dashboard",href:"/admin",icon:"layout-dashboard"},
    {group:"Care",label:"Appointments",href:"/admin/appointments",icon:"calendar-check"},
    {group:"Directory",label:"Patients",href:"/admin/patients",icon:"users"},
    {group:"Directory",label:"Doctors",href:"/admin/doctors",icon:"stethoscope"},
    {group:"Directory",label:"Departments",href:"/admin/departments",icon:"building-2"},
    {group:"People",label:"Staff",href:"/admin/staff",icon:"contact"},
    {group:"Insights",label:"Reports",href:"/admin/reports",icon:"chart-no-axes-combined"},
    {group:"Governance",label:"Audit logs",href:"/admin/audit",icon:"clipboard-list"},
    {group:"Governance",label:"System health",href:"/admin/system-health",icon:"activity"}
  ],
  "super-admin": [
    {group:"Platform",label:"Platform overview",href:"/super-admin",icon:"layout-dashboard"},
    {group:"Platform",label:"Administrators",href:"/super-admin/administrators",icon:"users"},
  ]
};

export const workspaceLabels: Record<WorkspaceKey,string> = {
  patient:"Patient workspace",doctor:"Doctor workspace",receptionist:"Reception workspace",
  "clinic-admin":"Clinic administration","super-admin":"Platform administration"
};
