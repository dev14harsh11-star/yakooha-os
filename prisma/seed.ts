/**
 * YAKOOHA OS — seed (§ realistic data)
 *
 * Idempotent-ish: refuses to run if users already exist.
 * All dates are generated relative to *now* so the app always looks alive:
 * overdue invoices, tasks due today, a meeting this evening, and so on.
 *
 * Run: npm run db:seed   (SEED_PASSWORD env sets the shared partner password)
 */
import { PrismaClient, type Prisma } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const TZ = "Asia/Kolkata";
const DAY = 24 * 60 * 60 * 1000;

/** IST calendar date (YYYY-MM-DD) for now + n days. */
function istDate(offsetDays: number): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(Date.now() + offsetDays * DAY));
}

/** A Date at an IST wall-clock time, n days from today. */
function at(offsetDays: number, time = "11:00"): Date {
  return new Date(`${istDate(offsetDays)}T${time}:00+05:30`);
}

async function main() {
  const existing = await prisma.user.count();
  if (existing > 0) {
    console.log("Seed skipped — users already exist. (Wipe the DB to reseed.)");
    return;
  }

  const password = process.env.SEED_PASSWORD ?? "yakooha-dev-2026";
  const passwordHash = await bcrypt.hash(password, 12);

  /* ── Partners ─────────────────────────────────────────────────────── */
  const [harsh, yash, kunal] = await Promise.all([
    prisma.user.create({
      data: {
        name: "Harsh Pandey",
        email: "harsh@yakooha.com",
        passwordHash,
        role: "CEO",
        title: "CEO · Development",
        phone: "+91 98765 10001",
      },
    }),
    prisma.user.create({
      data: {
        name: "Yash Sharma",
        email: "yash@yakooha.com",
        passwordHash,
        role: "COFOUNDER",
        title: "Co-founder · Meta Ads & Social",
        phone: "+91 98765 10002",
      },
    }),
    prisma.user.create({
      data: {
        name: "Kunal Verma",
        email: "kunal@yakooha.com",
        passwordHash,
        role: "COFOUNDER",
        title: "Co-founder · SEO & Content",
        phone: "+91 98765 10003",
      },
    }),
  ]);

  /* ── Clients ──────────────────────────────────────────────────────── */
  const aarna = await prisma.client.create({
    data: {
      name: "Aarna Wellness",
      industry: "D2C · Ayurveda",
      status: "ACTIVE",
      ownerId: yash.id,
      contactName: "Meera Iyer",
      contactEmail: "meera@aarnawellness.in",
      contactPhone: "+91 98200 44551",
      startDate: at(-120),
      contractValue: 240000,
      notes: "Monthly retainer: Meta ads + site upkeep. Festive push planned for Oct.",
    },
  });
  const meridian = await prisma.client.create({
    data: {
      name: "Meridian Interiors",
      industry: "Interior design",
      status: "ACTIVE",
      ownerId: harsh.id,
      contactName: "Rohit Malhotra",
      contactEmail: "rohit@meridianinteriors.in",
      contactPhone: "+91 99870 22314",
      startDate: at(-200),
      contractValue: 480000,
      notes: "Portfolio site + CMS. Rohit prefers WhatsApp; invoices go to accounts@.",
    },
  });
  const kaveri = await prisma.client.create({
    data: {
      name: "Kaveri Organics",
      industry: "FMCG · Organic foods",
      status: "ACTIVE",
      ownerId: kunal.id,
      contactName: "Ananya Rao",
      contactEmail: "ananya@kaveriorganics.com",
      contactPhone: "+91 96110 78432",
      startDate: at(-90),
      contractValue: 180000,
      notes: "SEO retainer. Quarterly content calendar signed off till Sep.",
    },
  });
  const truenorth = await prisma.client.create({
    data: {
      name: "TrueNorth Realty",
      industry: "Real estate",
      status: "PAUSED",
      ownerId: yash.id,
      contactName: "Vikram Shetty",
      contactEmail: "vikram@truenorthrealty.in",
      startDate: at(-260),
      contractValue: 320000,
      notes: "Paused after phase 1 — waiting on their new project launch. One invoice pending.",
    },
  });
  const zylo = await prisma.client.create({
    data: {
      name: "Zylo Fintech",
      industry: "Fintech · SaaS",
      status: "LEAD",
      ownerId: harsh.id,
      contactName: "Priya Nair",
      contactEmail: "priya@zylo.fi",
      notes: "Inbound via LinkedIn. Wants a discovery sprint before committing to a rebuild.",
    },
  });
  const brew = await prisma.client.create({
    data: {
      name: "Bombay Brew Co.",
      industry: "F&B · Cafés",
      status: "CHURNED",
      ownerId: kunal.id,
      contactName: "Arjun Desai",
      contactEmail: "arjun@bombaybrew.co",
      contactPhone: "+91 98332 10987",
      startDate: at(-400),
      contractValue: 150000,
      notes: "Brand site delivered last year. Churned after in-housing marketing.",
    },
  });

  /* ── Projects ─────────────────────────────────────────────────────── */
  const aarnaSite = await prisma.project.create({
    data: {
      name: "Website revamp",
      description: "Next.js storefront refresh: new PDPs, reviews, and a lighter checkout.",
      clientId: aarna.id,
      ownerId: harsh.id,
      status: "ACTIVE",
      startDate: at(-45),
      deadline: at(20),
      budget: 150000,
      progress: 65,
      members: { create: [{ userId: harsh.id }, { userId: yash.id }] },
    },
  });
  const aarnaAds = await prisma.project.create({
    data: {
      name: "Festive Meta campaign",
      description: "Diwali-lead creative testing → scale winners through October.",
      clientId: aarna.id,
      ownerId: yash.id,
      status: "ACTIVE",
      startDate: at(-10),
      deadline: at(30),
      budget: 60000,
      progress: 25,
      members: { create: [{ userId: yash.id }] },
    },
  });
  const meridianSite = await prisma.project.create({
    data: {
      name: "Portfolio site + CMS",
      description: "Case-study driven portfolio with a headless CMS for the studio team.",
      clientId: meridian.id,
      ownerId: harsh.id,
      status: "AT_RISK",
      startDate: at(-80),
      deadline: at(-5),
      budget: 360000,
      progress: 80,
      members: { create: [{ userId: harsh.id }, { userId: kunal.id }] },
    },
  });
  const kaveriSeo = await prisma.project.create({
    data: {
      name: "SEO retainer · Q3",
      description: "Category-page cleanup, 8 posts/month, and a backlink sprint.",
      clientId: kaveri.id,
      ownerId: kunal.id,
      status: "ACTIVE",
      startDate: at(-46),
      deadline: at(45),
      budget: 90000,
      progress: 40,
      members: { create: [{ userId: kunal.id }] },
    },
  });
  const truenorthFunnel = await prisma.project.create({
    data: {
      name: "Lead-gen funnel",
      description: "Landing pages + Meta lead forms for site visits.",
      clientId: truenorth.id,
      ownerId: yash.id,
      status: "ON_HOLD",
      startDate: at(-150),
      deadline: at(-60),
      budget: 120000,
      progress: 55,
      members: { create: [{ userId: yash.id }] },
    },
  });
  const zyloSprint = await prisma.project.create({
    data: {
      name: "Discovery sprint",
      description: "Two-week audit of the current product + rebuild proposal.",
      clientId: zylo.id,
      ownerId: harsh.id,
      status: "PLANNING",
      startDate: at(7),
      deadline: at(21),
      progress: 0,
      members: { create: [{ userId: harsh.id }] },
    },
  });
  await prisma.project.create({
    data: {
      name: "Brand site",
      description: "Delivered 2025 — kept for records.",
      clientId: brew.id,
      ownerId: harsh.id,
      status: "COMPLETED",
      startDate: at(-380),
      deadline: at(-320),
      budget: 150000,
      progress: 100,
      members: { create: [{ userId: harsh.id }] },
    },
  });

  /* ── Tasks ────────────────────────────────────────────────────────── */
  const t = (data: Prisma.TaskUncheckedCreateInput) => prisma.task.create({ data });

  const taskCheckout = await t({
    title: "Fix checkout coupon edge case",
    description: "Coupon + COD combo drops the discount at payment step. Repro in staging notes.",
    status: "IN_PROGRESS",
    priority: "URGENT",
    assigneeId: harsh.id,
    creatorId: harsh.id,
    clientId: aarna.id,
    projectId: aarnaSite.id,
    dueAt: at(0, "17:00"),
    tags: ["dev", "bug"],
  });
  await t({
    title: "PDP review widget — final QA",
    status: "REVIEW",
    priority: "HIGH",
    assigneeId: harsh.id,
    creatorId: harsh.id,
    clientId: aarna.id,
    projectId: aarnaSite.id,
    dueAt: at(1, "13:00"),
    tags: ["dev"],
  });
  const taskCreatives = await t({
    title: "Ship 6 festive ad creatives for testing",
    description: "3 statics + 3 reels. Hooks from the July winners doc.",
    status: "IN_PROGRESS",
    priority: "HIGH",
    assigneeId: yash.id,
    creatorId: yash.id,
    clientId: aarna.id,
    projectId: aarnaAds.id,
    dueAt: at(2, "18:00"),
    tags: ["meta-ads", "creative"],
  });
  await t({
    title: "Set up CAPI + verify pixel events",
    status: "TODO",
    priority: "MEDIUM",
    assigneeId: yash.id,
    creatorId: harsh.id,
    clientId: aarna.id,
    projectId: aarnaAds.id,
    dueAt: at(5, "12:00"),
    tags: ["meta-ads", "tracking"],
  });
  const taskCms = await t({
    title: "Migrate 12 case studies into CMS",
    description: "Rohit's team sent final copy for 9; chase the last 3.",
    status: "IN_PROGRESS",
    priority: "URGENT",
    assigneeId: harsh.id,
    creatorId: harsh.id,
    clientId: meridian.id,
    projectId: meridianSite.id,
    dueAt: at(-2, "19:00"),
    tags: ["dev", "content"],
  });
  await t({
    title: "Meridian go-live checklist",
    description: "DNS, redirects, OG images, analytics, uptime monitor.",
    status: "TODO",
    priority: "HIGH",
    assigneeId: harsh.id,
    creatorId: harsh.id,
    clientId: meridian.id,
    projectId: meridianSite.id,
    dueAt: at(3, "11:00"),
    tags: ["dev", "launch"],
  });
  await t({
    title: "Write alt text + image compression pass",
    status: "WAITING",
    priority: "LOW",
    assigneeId: kunal.id,
    creatorId: harsh.id,
    clientId: meridian.id,
    projectId: meridianSite.id,
    dueAt: at(6),
    tags: ["seo"],
  });
  const taskAudit = await t({
    title: "Technical SEO audit — category pages",
    description: "Crawl, fix canonicals, and de-index thin tag pages.",
    status: "IN_PROGRESS",
    priority: "HIGH",
    assigneeId: kunal.id,
    creatorId: kunal.id,
    clientId: kaveri.id,
    projectId: kaveriSeo.id,
    dueAt: at(-5, "18:00"),
    tags: ["seo", "audit"],
  });
  await t({
    title: "August content calendar → 8 briefs",
    status: "COMPLETED",
    priority: "MEDIUM",
    assigneeId: kunal.id,
    creatorId: kunal.id,
    clientId: kaveri.id,
    projectId: kaveriSeo.id,
    dueAt: at(-9),
    completedAt: at(-8, "16:20"),
    tags: ["seo", "content"],
  });
  await t({
    title: "Backlink outreach — batch 2 (20 prospects)",
    status: "TODO",
    priority: "MEDIUM",
    assigneeId: kunal.id,
    creatorId: kunal.id,
    clientId: kaveri.id,
    projectId: kaveriSeo.id,
    dueAt: at(8),
    tags: ["seo", "outreach"],
  });
  await t({
    title: "Chase Meridian on pending ₹1.0L (INV-2026-002)",
    status: "TODO",
    priority: "URGENT",
    assigneeId: harsh.id,
    creatorId: harsh.id,
    clientId: meridian.id,
    dueAt: at(0, "16:00"),
    tags: ["finance"],
  });
  await t({
    title: "Prep Zylo discovery proposal deck",
    status: "IN_PROGRESS",
    priority: "HIGH",
    assigneeId: harsh.id,
    creatorId: harsh.id,
    clientId: zylo.id,
    projectId: zyloSprint.id,
    dueAt: at(4, "10:00"),
    tags: ["sales"],
  });
  await t({
    title: "Draft TrueNorth restart note",
    description: "Short email: what phase 2 covers, revised pricing, timeline.",
    status: "BACKLOG",
    priority: "LOW",
    assigneeId: yash.id,
    creatorId: yash.id,
    clientId: truenorth.id,
    tags: ["sales"],
  });
  await t({
    title: "Q3 P&L review with CA",
    status: "TODO",
    priority: "MEDIUM",
    assigneeId: harsh.id,
    creatorId: harsh.id,
    dueAt: at(12),
    tags: ["internal", "finance"],
  });
  await t({
    title: "Refresh yakooha.com case-study page",
    status: "BACKLOG",
    priority: "LOW",
    assigneeId: kunal.id,
    creatorId: harsh.id,
    tags: ["internal", "content"],
  });
  await t({
    title: "Renew Figma + set seats to 3",
    status: "COMPLETED",
    priority: "LOW",
    assigneeId: harsh.id,
    creatorId: harsh.id,
    dueAt: at(-15),
    completedAt: at(-15, "12:40"),
    tags: ["internal", "ops"],
  });
  await t({
    title: "Aarna reels — hand off raw footage to editor",
    status: "COMPLETED",
    priority: "MEDIUM",
    assigneeId: yash.id,
    creatorId: yash.id,
    clientId: aarna.id,
    projectId: aarnaAds.id,
    dueAt: at(-3),
    completedAt: at(-3, "20:10"),
    tags: ["creative"],
  });
  await t({
    title: "Old lead-form cleanup (cancelled after pause)",
    status: "CANCELLED",
    priority: "LOW",
    assigneeId: yash.id,
    creatorId: yash.id,
    clientId: truenorth.id,
    projectId: truenorthFunnel.id,
    tags: ["meta-ads"],
  });

  /* comments + a reminder */
  await prisma.taskComment.createMany({
    data: [
      {
        taskId: taskCheckout.id,
        authorId: yash.id,
        body: "Two customers hit this yesterday — flagging as it's costing conversions.",
        createdAt: at(-1, "10:12"),
      },
      {
        taskId: taskCheckout.id,
        authorId: harsh.id,
        body: "Reproduced. It's the discount recalculation on payment-method switch. Fix going into staging today.",
        createdAt: at(-1, "12:47"),
      },
      {
        taskId: taskCms.id,
        authorId: kunal.id,
        body: "I'll do the meta titles/descriptions as the studies land — send them in batches.",
        createdAt: at(-2, "15:05"),
      },
      {
        taskId: taskAudit.id,
        authorId: kunal.id,
        body: "Crawl done. 60+ thin tag pages to no-index; canonical fixes listed in the sheet.",
        createdAt: at(-4, "18:30"),
      },
    ],
  });
  await prisma.taskReminder.create({
    data: {
      taskId: taskCreatives.id,
      userId: yash.id,
      remindAt: at(1, "09:30"),
      channels: ["IN_APP", "WHATSAPP"],
    },
  });

  /* ── Meetings ─────────────────────────────────────────────────────── */
  const meridianReview = await prisma.meeting.create({
    data: {
      title: "Meridian · delivery review",
      type: "CLIENT",
      clientId: meridian.id,
      projectId: meridianSite.id,
      startsAt: at(-3, "15:00"),
      endsAt: at(-3, "15:45"),
      location: "Google Meet",
      agenda: "Walk through the staging site, agree the go-live date, and settle the pending invoice.",
      createdById: harsh.id,
      participants: {
        create: [{ userId: harsh.id }, { userId: yash.id }, { userId: kunal.id }],
      },
    },
  });
  const minute = await prisma.meetingMinute.create({
    data: {
      meetingId: meridianReview.id,
      createdById: harsh.id,
      discussion:
        "Rohit is happy with the design direction. Three case studies still missing copy from their side. " +
        "They asked for a small tweak to the projects filter. Payment for INV-2026-002 promised within the week.",
      decisions:
        "Go-live targeted for next Friday, conditional on the last case studies arriving by Tuesday. " +
        "Filter tweak is in scope; anything further is a phase-2 item.",
    },
  });
  // Action item already converted → task
  const convertedTask = await t({
    title: "Tweak projects filter (client request from review)",
    description: "From MOM: allow filtering case studies by space type as well as style.",
    status: "TODO",
    priority: "MEDIUM",
    assigneeId: harsh.id,
    creatorId: harsh.id,
    clientId: meridian.id,
    projectId: meridianSite.id,
    dueAt: at(2, "18:00"),
    tags: ["meeting", "dev"],
  });
  await prisma.meetingActionItem.createMany({
    data: [
      {
        minuteId: minute.id,
        description: "Tweak projects filter (space type + style)",
        ownerId: harsh.id,
        dueDate: at(2),
        taskId: convertedTask.id,
      },
      {
        minuteId: minute.id,
        description: "Chase remaining 3 case-study drafts from Rohit's team",
        ownerId: kunal.id,
        dueDate: at(1),
      },
      {
        minuteId: minute.id,
        description: "Confirm hosting plan sizing before launch",
      },
    ],
  });
  await prisma.meeting.create({
    data: {
      title: "Weekly partner sync",
      type: "INTERNAL",
      startsAt: at(0, "18:30"),
      endsAt: at(0, "19:15"),
      location: "Office · Andheri",
      agenda: "Pipeline, collections, and the Meridian launch plan.",
      createdById: harsh.id,
      participants: {
        create: [{ userId: harsh.id }, { userId: yash.id }, { userId: kunal.id }],
      },
    },
  });
  await prisma.meeting.create({
    data: {
      title: "Zylo · discovery kickoff",
      type: "CLIENT",
      clientId: zylo.id,
      projectId: zyloSprint.id,
      startsAt: at(8, "11:00"),
      endsAt: at(8, "12:00"),
      location: "Google Meet",
      agenda: "Access, stakeholders, and success criteria for the sprint.",
      createdById: harsh.id,
      participants: { create: [{ userId: harsh.id }, { userId: yash.id }] },
    },
  });

  /* ── Invoices & payments ──────────────────────────────────────────── */
  const inv1 = await prisma.invoice.create({
    data: {
      number: "INV-2026-001",
      clientId: meridian.id,
      projectId: meridianSite.id,
      issueDate: at(-70),
      dueDate: at(-40),
      amount: 200000,
      status: "PAID",
      notes: "Milestone 1 · design + build kickoff.",
    },
  });
  await prisma.payment.create({
    data: {
      invoiceId: inv1.id,
      amount: 200000,
      paidAt: at(-38, "14:20"),
      method: "BANK_TRANSFER",
      reference: "UTR N038241172",
      recordedById: harsh.id,
    },
  });

  const inv2 = await prisma.invoice.create({
    data: {
      number: "INV-2026-002",
      clientId: meridian.id,
      projectId: meridianSite.id,
      issueDate: at(-30),
      dueDate: at(-2),
      amount: 160000,
      status: "PARTIALLY_PAID", // effective status renders as Overdue
      notes: "Milestone 2 · CMS + content migration.",
    },
  });
  await prisma.payment.create({
    data: {
      invoiceId: inv2.id,
      amount: 60000,
      paidAt: at(-6, "11:05"),
      method: "BANK_TRANSFER",
      reference: "UTR N061554901",
      recordedById: harsh.id,
    },
  });

  const inv3 = await prisma.invoice.create({
    data: {
      number: "INV-2026-003",
      clientId: aarna.id,
      issueDate: at(-20),
      dueDate: at(10),
      amount: 120000,
      status: "PARTIALLY_PAID",
      notes: "Retainer · Jul–Aug.",
    },
  });
  await prisma.payment.create({
    data: {
      invoiceId: inv3.id,
      amount: 60000,
      paidAt: at(-3, "17:40"),
      method: "UPI",
      reference: "AXIS-88213377",
      recordedById: yash.id,
    },
  });

  await prisma.invoice.create({
    data: {
      number: "INV-2026-004",
      clientId: kaveri.id,
      projectId: kaveriSeo.id,
      issueDate: at(-12),
      dueDate: at(2),
      amount: 45000,
      status: "SENT",
      notes: "SEO retainer · August.",
    },
  });
  await prisma.invoice.create({
    data: {
      number: "INV-2026-005",
      clientId: truenorth.id,
      projectId: truenorthFunnel.id,
      issueDate: at(-90),
      dueDate: at(-60),
      amount: 80000,
      status: "OVERDUE",
      notes: "Phase 1 close-out — pending since the pause.",
    },
  });
  await prisma.invoice.create({
    data: {
      number: "INV-2026-006",
      clientId: aarna.id,
      projectId: aarnaAds.id,
      issueDate: at(-1),
      dueDate: at(14),
      amount: 60000,
      status: "DRAFT",
      notes: "Festive campaign · management fee.",
    },
  });
  const invOld = await prisma.invoice.create({
    data: {
      number: "INV-2025-014",
      clientId: brew.id,
      issueDate: at(-370),
      dueDate: at(-340),
      amount: 150000,
      status: "PAID",
      notes: "Brand site · full and final.",
    },
  });
  await prisma.payment.create({
    data: {
      invoiceId: invOld.id,
      amount: 150000,
      paidAt: at(-345, "12:00"),
      method: "BANK_TRANSFER",
      reference: "UTR N912004518",
      recordedById: kunal.id,
    },
  });

  /* ── Expenses ─────────────────────────────────────────────────────── */
  await prisma.expense.createMany({
    data: [
      { amount: 3540, date: at(-2), category: "SOFTWARE", description: "Figma · annual (3 seats)", paidById: harsh.id, method: "CARD" },
      { amount: 1652, date: at(-4), category: "SOFTWARE", description: "Vercel Pro · August", paidById: harsh.id, method: "CARD" },
      { amount: 12500, date: at(-6), category: "ADVERTISING", description: "Meta ad spend top-up — Aarna", paidById: yash.id, clientId: aarna.id, projectId: aarnaAds.id, method: "CARD" },
      { amount: 4200, date: at(-8), category: "CONTRACTORS", description: "Reels editor — 4 videos", paidById: yash.id, clientId: aarna.id, method: "UPI" },
      { amount: 2999, date: at(-11), category: "SOFTWARE", description: "Ahrefs Lite · August", paidById: kunal.id, method: "CARD" },
      { amount: 860, date: at(-13), category: "TRAVEL", description: "Cabs — Meridian studio visit", paidById: harsh.id, clientId: meridian.id, method: "UPI" },
      { amount: 18000, date: at(-18), category: "OFFICE", description: "Co-working · August (3 desks)", paidById: harsh.id, method: "BANK_TRANSFER" },
      { amount: 5310, date: at(-24), category: "EQUIPMENT", description: "Boom mic + tripod for reels", paidById: yash.id, method: "CARD" },
      { amount: 7500, date: at(-32), category: "CONTRACTORS", description: "Content writer — Kaveri batch 1", paidById: kunal.id, clientId: kaveri.id, projectId: kaveriSeo.id, method: "UPI" },
      { amount: 2400, date: at(-41), category: "MARKETING", description: "LinkedIn boosted post — case study", paidById: yash.id, method: "CARD" },
      { amount: 1180, date: at(-55), category: "OTHER", description: "Client dinner — Rohit (Meridian)", paidById: harsh.id, clientId: meridian.id, method: "CARD" },
      { amount: 17700, date: at(-49), category: "OFFICE", description: "Co-working · July", paidById: harsh.id, method: "BANK_TRANSFER" },
      { amount: 11200, date: at(-70), category: "ADVERTISING", description: "Meta ad spend — TrueNorth (pre-pause)", paidById: yash.id, clientId: truenorth.id, method: "CARD" },
      { amount: 3200, date: at(-95), category: "SOFTWARE", description: "Notion + Google Workspace", paidById: harsh.id, method: "CARD" },
    ],
  });

  /* ── Notifications ────────────────────────────────────────────────── */
  await prisma.notification.createMany({
    data: [
      {
        userId: harsh.id,
        type: "PAYMENT_RECEIVED",
        title: "₹60,000 received from Aarna Wellness",
        body: "Yash recorded a UPI payment against INV-2026-003.",
        href: `/clients/${aarna.id}`,
        createdAt: at(-3, "17:41"),
      },
      {
        userId: harsh.id,
        type: "PAYMENT_OVERDUE",
        title: "INV-2026-002 is overdue",
        body: "Meridian Interiors · ₹1,00,000 outstanding.",
        href: "/finance",
        createdAt: at(-1, "09:00"),
      },
      {
        userId: harsh.id,
        type: "TASK_ASSIGNED",
        title: "New task from the Meridian review",
        body: "Tweak projects filter (client request from review)",
        href: `/tasks/${convertedTask.id}`,
        createdAt: at(-3, "16:02"),
        readAt: at(-3, "18:30"),
      },
      {
        userId: yash.id,
        type: "REMINDER",
        title: "Reminder set: festive creatives",
        body: "You'll be nudged tomorrow at 9:30 AM (in-app + WhatsApp).",
        href: `/tasks/${taskCreatives.id}`,
        createdAt: at(-1, "19:20"),
        readAt: at(-1, "19:25"),
      },
      {
        userId: yash.id,
        type: "MEETING_UPCOMING",
        title: "Zylo · discovery kickoff scheduled",
        body: "Harsh added you as a participant.",
        href: "/meetings",
        createdAt: at(-2, "12:10"),
      },
      {
        userId: kunal.id,
        type: "TASK_ASSIGNED",
        title: "Assigned: alt text + image compression pass",
        body: "Meridian Interiors · due in 6 days.",
        href: "/tasks",
        createdAt: at(-2, "10:15"),
      },
    ],
  });

  /* ── Activity feed ────────────────────────────────────────────────── */
  await prisma.activity.createMany({
    data: [
      { actorId: yash.id, action: "payment.recorded", summary: "Yash Sharma recorded ₹60,000 against INV-2026-003 (Aarna Wellness)", entityType: "Invoice", entityId: inv3.id, clientId: aarna.id, createdAt: at(-3, "17:40") },
      { actorId: harsh.id, action: "minutes.saved", summary: "Harsh Pandey saved minutes for “Meridian · delivery review”", entityType: "Meeting", entityId: meridianReview.id, clientId: meridian.id, createdAt: at(-3, "16:00") },
      { actorId: harsh.id, action: "task.created", summary: "Harsh Pandey converted an action item into a task for Meridian Interiors", entityType: "Task", entityId: convertedTask.id, clientId: meridian.id, projectId: meridianSite.id, createdAt: at(-3, "16:02") },
      { actorId: kunal.id, action: "task.completed", summary: "Kunal Verma completed “August content calendar → 8 briefs”", entityType: "Task", entityId: "seed", clientId: kaveri.id, projectId: kaveriSeo.id, createdAt: at(-8, "16:20") },
      { actorId: yash.id, action: "expense.logged", summary: "Yash Sharma logged ₹12,500 ad-spend top-up for Aarna Wellness", entityType: "Expense", entityId: "seed", clientId: aarna.id, createdAt: at(-6, "13:00") },
      { actorId: harsh.id, action: "invoice.created", summary: "Harsh Pandey drafted INV-2026-006 for Aarna Wellness", entityType: "Invoice", entityId: "seed", clientId: aarna.id, createdAt: at(-1, "11:30") },
      { actorId: harsh.id, action: "client.created", summary: "Harsh Pandey added Zylo Fintech as a lead", entityType: "Client", entityId: zylo.id, clientId: zylo.id, createdAt: at(-14, "10:00") },
      { actorId: yash.id, action: "client.status", summary: "Yash Sharma paused TrueNorth Realty", entityType: "Client", entityId: truenorth.id, clientId: truenorth.id, createdAt: at(-58, "15:45") },
    ],
  });

  await prisma.auditLog.create({
    data: {
      userId: yash.id,
      action: "client.status.updated",
      entityType: "Client",
      entityId: truenorth.id,
      before: { status: "ACTIVE" },
      after: { status: "PAUSED" },
      createdAt: at(-58, "15:45"),
    },
  });

  /* ── Personal notes ───────────────────────────────────────────────── */
  await prisma.personalNote.createMany({
    data: [
      {
        userId: harsh.id,
        title: "Q3 focus",
        body: "1. Meridian live + collect balance\n2. Close Zylo sprint\n3. Ship YAKOOHA case-study page",
        pinned: true,
      },
      {
        userId: harsh.id,
        body: "Ask CA about GST on the Zylo advance if it lands this month.",
      },
      {
        userId: yash.id,
        title: "Creative hooks that worked",
        body: "“3 kitchens, one budget” · before/after sliders · founder voiceover reels.",
        pinned: true,
      },
      {
        userId: kunal.id,
        body: "Pitch Kaveri a recipe-schema experiment once the audit ships.",
      },
    ],
  });

  console.log("Seeded YAKOOHA OS ✓");
  console.log("Login: harsh@yakooha.com / yash@yakooha.com / kunal@yakooha.com");
  console.log(`Password: ${password}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
