export interface ProjectData {
  id: string;
  name: string;
  status: string;
  objective?: string | null;
  deliverables?: string | null;
  featuresIncluded?: string | null;
  featuresExcluded?: string | null;
  technology?: string | null;
  clientDependencies?: string | null;
  milestones?: string | null;
  acceptanceCriteria?: string | null;
  revisionAllowance?: string | null;
  supportPeriod?: string | null;
  ipOwnership?: string | null;
  thirdPartyCosts?: string | null;
  paymentSchedule?: string | null;
  cancellationTerms?: string | null;
  specialTerms?: string | null;
  sowRef?: string | null;
  services?: Array<{
    id: string;
    description: string;
    quantity: number;
    ratePaise: number;
    amountPaise: number;
    sort: number;
    service?: { name: string; unit: string | null } | null;
  }>;
}

export interface ClientData {
  id: string;
  organizationId: string;
  legalName: string;
  companyName?: string | null;
  address?: string | null;
  billingAddress?: string | null;
  contactName?: string | null;
  email?: string | null;
  phone?: string | null;
  gstin?: string | null;
  authorizedRepresentative?: string | null;
  designation?: string | null;
  website?: string | null;
  notes?: string | null;
  status: string;
  contacts?: Array<{ id: string; name: string; email: string | null; phone: string | null; designation: string | null; isPrimary: boolean }>;
}