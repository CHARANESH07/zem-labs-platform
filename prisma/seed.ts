import { PrismaClient } from "@prisma/client";
import {
  ROLES,
  ROLE_PERMISSIONS_MAP,
  PERMISSIONS,
  TEMPLATE_STATUS,
  type Permission,
  type Role,
} from "../src/lib/constants";
import { hashPassword, generateTotpSecret, totpKeyUri } from "../src/lib/auth";

const prisma = new PrismaClient();

// Source PDF checksums (authoritative current files — see spec.md §1).
const SOURCE_CHECKSUMS: Record<string, string> = {
  "ZEM_Labs_Example_Document_Pack.pdf": "05ce44c3617767c84326a537c9a589fa",
  "ZEM_Labs_Client_Agreement_Professional_Blank.pdf": "9bf93588947d3e9528cc08ee24989848",
  "ZEM_Labs_Client_Agreement_Lawyer_Review_Version_FIXED.pdf": "f06dfc5c20e8681e837a5ff4555c1d82",
  "ZEM_Labs_Invoice_Blank.pdf": "5d0923456a07cf48d2f43a10e9797ba7",
  "ZEM_Labs_Payment_Receipt_Blank.pdf": "c3e5cc1e3d6755e22d1c33239103d99d",
};

const DEMO_PASSWORD = "Zemlabs@123";

const TEMPLATES = [
  {
    templateId: "QUOTATION",
    templateType: "QUOTATION",
    version: "1.0",
    sourcePdf: "ZEM_Labs_Example_Document_Pack.pdf",
  },
  {
    templateId: "AGREEMENT_PROFESSIONAL",
    templateType: "AGREEMENT_PROFESSIONAL",
    version: "1.1",
    sourcePdf: "ZEM_Labs_Client_Agreement_Professional_Blank.pdf",
  },
  {
    templateId: "AGREEMENT_LAWYER",
    templateType: "AGREEMENT_LAWYER",
    version: "1.1",
    sourcePdf: "ZEM_Labs_Client_Agreement_Lawyer_Review_Version_FIXED.pdf",
  },
  {
    templateId: "SOW",
    templateType: "SOW",
    version: "1.0",
    sourcePdf: "ZEM_Labs_Client_Agreement_Lawyer_Review_Version_FIXED.pdf",
  },
  {
    templateId: "INVOICE",
    templateType: "INVOICE",
    version: "1.0",
    sourcePdf: "ZEM_Labs_Invoice_Blank.pdf",
  },
  {
    templateId: "RECEIPT",
    templateType: "RECEIPT",
    version: "1.0",
    sourcePdf: "ZEM_Labs_Payment_Receipt_Blank.pdf",
  },
  {
    templateId: "PACK",
    templateType: "PACK",
    version: "1.0",
    sourcePdf: "ZEM_Labs_Example_Document_Pack.pdf",
  },
];

async function main() {
  console.log("Seeding ZEM Labs platform…");

  const org = await prisma.organization.upsert({
    where: { slug: "zem-labs" },
    update: {},
    create: {
      name: "ZEM Labs",
      slug: "zem-labs",
      legalName: "ZEM Labs",
      email: "connect@zemlabs.in",
      phone: "+91 90000 11111",
      gstin: "Not applicable / not registered",
      tagline: "Building Intelligent Solutions",
      website: "www.zemlabs.in",
      logoPath: "public/zemlabs-logo.jpeg",
    },
  });

  // --- Company (spec §11.1 — provider info printed on documents) ---
  // Name/email/phone drive the FROM block on every commercial form. Bank and
  // signatory details are set via Admin → Company Settings (fresh installs
  // start blank; re-running the seed does not overwrite them).
  await prisma.company.upsert({
    where: { organizationId: org.id },
    update: {
      name: "ZEMLABS",
      legalName: "ZEMLABS",
      email: "connect@zemlabs.in",
      phone: "9880601004",
      gstin: "",
      tagline: "Building Intelligent Solutions",
      website: "www.zemlabs.in",
    },
    create: {
      organizationId: org.id,
      name: "ZEMLABS",
      legalName: "ZEMLABS",
      email: "connect@zemlabs.in",
      phone: "9880601004",
      gstin: "",
      tagline: "Building Intelligent Solutions",
      website: "www.zemlabs.in",
      logoPath: "public/zemlabs-logo.jpeg",
    },
  });

  // --- Roles & permissions (mirror of src/lib/constants.ts) ---
  const perms = Object.values(PERMISSIONS);
  for (const code of perms) {
    await prisma.permission.upsert({
      where: { code },
      update: {},
      create: { code, description: code },
    });
  }
  const permIds = new Map<string, string>();
  for (const p of await prisma.permission.findMany()) permIds.set(p.code, p.id);

  const roles = Object.values(ROLES) as Role[];
  for (const role of roles) {
    await prisma.role.upsert({
      where: { name: role },
      update: { description: ROLE_DESC[role] },
      create: { name: role, description: ROLE_DESC[role] },
    });
  }

  // Rebuild role_permissions (idempotent).
  for (const role of roles) {
    const roleRow = await prisma.role.findUnique({ where: { name: role } });
    if (!roleRow) continue;
    await prisma.rolePermission.deleteMany({ where: { roleId: roleRow.id } });
    for (const p of ROLE_PERMISSIONS_MAP[role]) {
      const pid = permIds.get(p);
      if (!pid) continue;
      await prisma.rolePermission.create({ data: { roleId: roleRow.id, permissionId: pid } });
    }
  }

  // --- Demo users ---
  const users: Array<{ email: string; name: string; role: Role; mfa?: boolean }> = [
    { email: "superadmin@zemlabs", name: "Super Admin", role: ROLES.SUPER_ADMIN, mfa: true },
    { email: "admin@zemlabs", name: "Admin", role: ROLES.ADMIN },
    { email: "accounts@zemlabs", name: "Accounts", role: ROLES.ACCOUNTS },
    { email: "pm@zemlabs", name: "Project Manager", role: ROLES.PROJECT_MANAGER },
    { email: "staff@zemlabs", name: "Staff", role: ROLES.STAFF },
    { email: "viewer@zemlabs", name: "Viewer", role: ROLES.VIEWER },
  ];

  for (const u of users) {
    const roleRow = await prisma.role.findUnique({ where: { name: u.role } });
    const passwordHash = hashPassword(DEMO_PASSWORD);
    let mfaSecret: string | undefined;
    let mfaEnabled = false;
    if (u.mfa) {
      mfaSecret = generateTotpSecret();
      mfaEnabled = true;
      console.log("=".repeat(70));
      console.log(`MFA enrolled for ${u.email}`);
      console.log(`TOTP secret: ${mfaSecret}`);
      console.log(`Authenticator URI: ${totpKeyUri(u.email, mfaSecret)}`);
      console.log("Add this to Google Authenticator / Authy, then sign in normally.");
      console.log("=".repeat(70));
    }
    const existing = await prisma.user.findUnique({ where: { email: u.email } });
    const user = await prisma.user.upsert({
      where: { email: u.email },
      update: {
        name: u.name,
        status: "ACTIVE",
        mfaEnabled,
        mfaSecret,
        passwordHash: existing ? existing.passwordHash : passwordHash,
      },
      create: {
        email: u.email,
        name: u.name,
        organizationId: org.id,
        passwordHash,
        status: "ACTIVE",
        mfaEnabled,
        mfaSecret,
      },
    });
    if (roleRow) {
      await prisma.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId: roleRow.id } },
        update: {},
        create: { userId: user.id, roleId: roleRow.id },
      });
    }
  }

  // --- Approved template registry (spec §10/§13) ---
  const superAdmin = await prisma.user.findUnique({ where: { email: "superadmin@zemlabs" } });
  for (const t of TEMPLATES) {
    const checksum = SOURCE_CHECKSUMS[t.sourcePdf] ?? "unknown";
    await prisma.template.upsert({
      where: { templateId_version: { templateId: t.templateId, version: t.version } },
      update: {
        status: TEMPLATE_STATUS.APPROVED,
        checksum,
        sourcePdf: t.sourcePdf,
        approvedBy: superAdmin?.id ?? null,
        approvedAt: new Date(),
      },
      create: {
        organizationId: org.id,
        templateId: t.templateId,
        templateType: t.templateType,
        version: t.version,
        status: TEMPLATE_STATUS.APPROVED,
        checksum,
        sourcePdf: t.sourcePdf,
        approvedBy: superAdmin?.id ?? null,
        approvedAt: new Date(),
        createdBy: superAdmin?.id ?? null,
      },
    });
  }

  // --- Demo client + project + services ---
  const pm = await prisma.user.findUnique({ where: { email: "pm@zemlabs" } });
  const client = await prisma.client.upsert({
    where: { id: "demo-client-apex" },
    update: {},
    create: {
      id: "demo-client-apex",
      organizationId: org.id,
      legalName: "Apex Systems Inc.",
      companyName: "Apex Systems Inc.",
      address: "1202 Tech Park, Outer Ring Road, Bengaluru, Karnataka 560103, India",
      billingAddress: "1202 Tech Park, Outer Ring Road, Bengaluru, Karnataka 560103, India",
      contactName: "Rohan Mehta",
      email: "rohan.mehta@apexsystems.in",
      phone: "+91 98765 43210",
      gstin: "29AAPCA1234F1Z5",
      authorizedRepresentative: "Rohan Mehta",
      designation: "Director",
      website: "https://apexsystems.in",
      notes: "Demo client seeded for UAT.",
      createdBy: pm?.id ?? null,
      status: "ACTIVE",
    },
  });

  const project = await prisma.project.upsert({
    where: { id: "demo-project-ecom" },
    update: {},
    create: {
      id: "demo-project-ecom",
      clientId: client.id,
      name: "E-Commerce Platform Build",
      status: "DRAFT",
      objective:
        "Design, build and deploy a production-grade e-commerce web platform with catalogue, checkout and payment integration.",
      deliverables:
        "Design system & UI, catalogue management, cart & checkout, Razorpay gateway integration, admin dashboard, documentation.",
      featuresIncluded: "Core storefront, order management, payment integration, 3 revision rounds.",
      featuresExcluded: "Mobile apps, inventory management, third-party marketplace integrations.",
      technology: "Next.js, PostgreSQL, Tailwind CSS, Razorpay",
      clientDependencies: "Brand assets, product data, payment gateway credentials.",
      milestones:
        '[{"name":"Discovery & Design","due":"2026-03-31","amountPaise":150000,"status":"PENDING"},{"name":"Build & Integration","due":"2026-05-31","amountPaise":300000,"status":"PENDING"},{"name":"QA & Launch","due":"2026-06-30","amountPaise":150000,"status":"PENDING"}]',
      acceptanceCriteria: "UAT sign-off on all core flows; Lighthouse ≥ 90.",
      revisionAllowance: "3 rounds of revisions per milestone.",
      supportPeriod: "3 months post-launch support included.",
      ipOwnership: "IP vests with ZEM Labs on full payment; license granted to client for their use.",
      thirdPartyCosts: "Domain, hosting, payment gateway fees billed at actuals.",
      paymentSchedule: "50% advance, 40% on milestone 2, 10% on launch.",
      cancellationTerms: "Work completed to date is billed; source delivered on full payment.",
      specialTerms: "Subject to agreement signed for this project.",
      sowRef: "SOW-2026-0001",
      createdBy: pm?.id ?? null,
    },
  });

  // Services catalogue
  const categories = ["Web Development", "Mobile Development", "Consulting"];
  for (const name of categories) {
    await prisma.serviceCategory.upsert({
      where: { organizationId_name: { organizationId: org.id, name } },
      update: {},
      create: { organizationId: org.id, name },
    });
  }
  const services = [
    { name: "Web Application Development", unit: "milestone", ratePaise: 600000 },
    { name: "Mobile App Development", unit: "milestone", ratePaise: 800000 },
    { name: "Technical Consulting", unit: "hour", ratePaise: 25000 },
    { name: "UI/UX Design", unit: "screen", ratePaise: 15000 },
  ];
  for (const s of services) {
    await prisma.service.upsert({
      where: { id: `svc-${s.name.replace(/\W+/g, "-").toLowerCase()}` },
      update: {},
      create: {
        id: `svc-${s.name.replace(/\W+/g, "-").toLowerCase()}`,
        organizationId: org.id,
        name: s.name,
        unit: s.unit,
        defaultRatePaise: s.ratePaise,
        isActive: true,
      },
    });
  }

  // Link project services (line items)
  const lineItems = [
    { description: "Design system & UI design", quantity: 1, ratePaise: 150000 },
    { description: "Core storefront build (catalogue, cart, checkout)", quantity: 1, ratePaise: 300000 },
    { description: "Payment integration (Razorpay) & admin dashboard", quantity: 1, ratePaise: 150000 },
    { description: "QA, deployment & documentation", quantity: 1, ratePaise: 100000 },
  ];
  for (const [i, li] of lineItems.entries()) {
    await prisma.projectService.upsert({
      where: { id: `ps-demo-${i}` },
      update: { description: li.description, quantity: li.quantity, ratePaise: li.ratePaise, amountPaise: Math.round(li.quantity * li.ratePaise) },
      create: {
        id: `ps-demo-${i}`,
        projectId: project.id,
        description: li.description,
        quantity: li.quantity,
        ratePaise: li.ratePaise,
        amountPaise: Math.round(li.quantity * li.ratePaise),
        sort: i,
      },
    });
  }

  console.log("Seed complete.");
  console.log(`Demo login (all roles): password ${DEMO_PASSWORD}`);
  console.log(`superadmin@zemlabs  → MFA enabled (secret printed above)`);
}

const ROLE_DESC: Record<Role, string> = {
  SUPER_ADMIN: "Full platform control incl. users, roles, templates",
  ADMIN: "Operational control; approvals; template management",
  PROJECT_MANAGER: "Clients, projects, quotations, agreements, documents",
  ACCOUNTS: "Financial operations — invoices, payments, receipts",
  STAFF: "Read + generate documents",
  VIEWER: "Read-only access",
};

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
