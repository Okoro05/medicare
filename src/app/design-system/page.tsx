import { Badge, Button, Card, EmptyState, PageHeader, Skeleton } from "@/components/medicare-ui";

export default function DesignSystemPage() {
  return <main className="min-h-screen bg-[#f7fafc] p-5 sm:p-10"><div className="mx-auto max-w-5xl">
    <PageHeader eyebrow="MediCare · Design system v1" title="Interface foundations" description="Reusable interface primitives based on the supplied MediCare design specification."/>
    <Card className="mb-6"><h2 className="mb-4 text-lg font-semibold">Status badges</h2><div className="flex flex-wrap gap-2"><Badge tone="success">Confirmed</Badge><Badge tone="warning">Pending</Badge><Badge tone="danger">Cancelled</Badge><Badge tone="info">In review</Badge><Badge>Draft</Badge></div></Card>
    <Card className="mb-6"><h2 className="mb-4 text-lg font-semibold">Buttons</h2><div className="flex flex-wrap gap-3"><Button>Primary action</Button><Button variant="secondary">Secondary</Button><Button variant="quiet">Quiet action</Button><Button variant="danger">Destructive action</Button></div></Card>
    <Card className="mb-6"><h2 className="mb-4 text-lg font-semibold">Loading states</h2><div className="grid gap-3 sm:grid-cols-3"><Skeleton className="h-24"/><Skeleton className="h-24"/><Skeleton className="h-24"/></div></Card>
    <Card><EmptyState title="No records to display" description="This is the standard empty state. Connect it to a real data query before using it in an operational workflow."/></Card>
  </div></main>;
}
