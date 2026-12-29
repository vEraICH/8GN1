// Holds what the two data files of the sample apps must keep: the counts, that every id points at
// something, every month, and the hard cases the components are proven on (issue 464). The builds are
// compared over weeks, so a change here changes what old and new show.
// Run: node --test exam/apps/data.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8"));
const records = read("./records.json");
const tracker = read("./tracker.json");

const TODAY = "2027-01-11";
const MONTHS = ["2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07", "2026-08", "2026-09", "2026-10", "2026-11", "2026-12", "2027-01"];
// Numbers that are never given to anybody: the ranges the regulators of these countries keep for fiction.
const FICTION_PHONES = [
  /^\+49 (40 66969|30 23125|221 4710|89 99998|69 90009) \d{3}$/,
  /^\+44 (20 7946 0|113 496 0|117 496 0|141 496 0|161 496 0)\d{3}$/,
  /^\+44 7700 900\d{3}$/,
  /^\+33 (1 99 00|2 61 91|3 53 01|4 65 71|5 36 49|6 39 98) \d{2} \d{2}$/,
  /^\+46 70 174 06 (0[5-9]|[1-9]\d)$/,
  /^\+61 [2378] 5550 \d{4}$/,
  /^\+1 \d{3} 555 01\d{2}$/,
];

const real = (date) => /^\d{4}-\d{2}-\d{2}$/.test(date) && new Date(`${date}T00:00:00Z`).toJSON()?.startsWith(date);
const ids = (list) => new Set(list.map((x) => x.id));
const unique = (list, what) => assert.equal(ids(list).size, list.length, `two ${what} share an id`);
const values = (list, key) => [...new Set(list.map((x) => x[key]))].sort();
const sharedFirstName = (people) => new Set(people.map((p) => p.name.split(" ")[0])).size < people.length;
const strings = (value) => (typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(strings) : []);
const some = (list, is, what) => assert.ok(list.some(is), `no ${what}`);

function common(data) {
  assert.equal(data.today, TODAY);
  assert.equal(data.people.length, 6);
  unique(data.people, "people");
  assert.equal(data.people.find((p) => p.id === data.signedInId)?.name, "Robin Stone");
  assert.ok(sharedFirstName(data.people), "no first name twice among the six people");
  // Every address, wherever it stands, also inside a note or a description.
  for (const text of strings(data)) {
    for (const [, domain] of text.matchAll(/@([\w.-]*\w)/g)) assert.match(`.${domain}`, /[.]example\.com$/, text);
    for (const [, host] of text.matchAll(/https?:\/\/([^/\s)]+)/g)) assert.match(`.${host}`, /[.]example\.com$/, text);
  }
}

test("records: counts, people and the lists the app chooses from", () => {
  common(records);
  assert.equal(records.customers.length, 40);
  assert.ok(records.countries.length >= 30, "about thirty countries");
  assert.equal(new Set(records.countries).size, records.countries.length);
  assert.deepEqual(records.plans.map((p) => p.name), ["Start", "Team", "Company"]);
  for (const plan of records.plans) assert.ok(plan.monthlyPrice > 0 && plan.includes.length === 3, plan.name);
  assert.ok(ids(records.plans).has(records.currentPlanId));
  assert.deepEqual(Object.values(records.settings).map((v) => typeof v), ["boolean", "boolean", "boolean"]);
});

test("records: every customer has every field, and every id points at something", () => {
  const { customers, people, countries } = records;
  const contacts = customers.flatMap((c) => c.contacts);
  const notes = customers.flatMap((c) => c.notes);
  unique(customers, "customers");
  unique(contacts, "contacts");
  unique(notes, "notes");
  const fields = ["id", "name", "city", "country", "status", "ownerId", "machines", "monthlyFee", "startDate", "billing", "invoiceByEmail", "invoiceEmail", "contractNote", "contacts", "notes", "fees"];
  for (const c of customers) {
    assert.deepEqual(Object.keys(c), fields, c.name);
    assert.ok(c.name && c.city, c.id);
    assert.ok(countries.includes(c.country), c.name);
    assert.ok(ids(people).has(c.ownerId), c.name);
    assert.ok(Number.isInteger(c.machines) && c.machines >= 1 && c.machines <= 200, c.name);
    assert.ok(Number.isInteger(c.monthlyFee) && c.monthlyFee >= 0, c.name);
    assert.ok(real(c.startDate) && c.startDate <= TODAY, c.name);
    assert.ok(["monthly", "quarterly", "yearly"].includes(c.billing), c.name);
    if (c.invoiceByEmail) assert.match(c.invoiceEmail, /^[^@\s]+@[^@\s]+$/, c.name);
    else assert.equal(c.invoiceEmail, "", c.name);
    for (const k of c.contacts) {
      assert.ok(k.name && k.role && k.email, c.name);
      assert.ok(FICTION_PHONES.some((range) => range.test(k.phone)), `${c.name}: a phone number outside the ranges kept for fiction`);
    }
    for (const n of c.notes) {
      assert.ok(ids(people).has(n.authorId) && n.text, c.name);
      assert.ok(real(n.date) && n.date <= TODAY, c.name);
    }
  }
});

test("records: every month is there, and the Reports numbers add up", () => {
  for (const c of records.customers) {
    assert.deepEqual(c.fees.map((f) => f.month), MONTHS, c.name);
    for (const f of c.fees) {
      assert.ok(Number.isInteger(f.amount) && f.amount >= 0, c.name);
      if (f.month < c.startDate.slice(0, 7)) assert.equal(f.amount, 0, `${c.name} paid before the contract started`);
    }
    // A contract that has stopped paying does not pay again. The one exception is c22, a gallery that pauses
    // every winter.
    const since = c.fees.filter((f) => f.month >= c.startDate.slice(0, 7));
    if (c.id !== "c22") assert.ok(!since.some((f, i) => f.amount > 0 && since[i - 1]?.amount === 0), `${c.name} pays again after stopping`);
    // This month's income is the fees of the active customers. A paused or ended contract pays nothing.
    assert.equal(c.fees.at(-1).amount, c.status === "active" ? c.monthlyFee : 0, c.name);
  }
});

test("records: the hard cases", () => {
  const { customers } = records;
  const active = customers.filter((c) => c.status === "active");
  const paid = (c) => c.fees.map((f) => f.amount).filter((a) => a > 0);
  some(customers, (c) => c.name.length >= 100, "very long company name");
  some(customers, (c) => c.name.length <= 3, "very short company name");
  some(customers, (c) => c.contacts.length === 0 && c.notes.length === 0, "customer without contacts and notes");
  some(customers, (c) => c.contacts.length >= 4 && c.notes.length >= 8, "customer with many contacts and notes");
  some(customers, (c) => new Set(c.contacts.map((k) => k.name.split(" ")[0])).size < c.contacts.length, "customer with two contacts of one first name");
  some(active, (c) => c.monthlyFee === 0, "active customer with a fee of 0");
  some(active, (c) => paid(c).at(-1) > paid(c)[0], "fee that rose");
  some(active, (c) => paid(c).at(-1) < paid(c)[0], "fee that fell");
  assert.deepEqual(values(customers, "status"), ["active", "ended", "on-hold"]);
  assert.deepEqual(values(customers, "billing"), ["monthly", "quarterly", "yearly"]);
  assert.deepEqual(values(customers, "invoiceByEmail"), [false, true]);
  assert.equal(values(customers, "ownerId").length, 6, "somebody looks after no customer");

  const perCity = Object.values(Object.groupBy(customers, (c) => c.city)).map((g) => g.length).sort((a, b) => b - a);
  assert.ok(perCity[0] >= 10 && perCity[0] >= 2 * perCity[1], "no city that has most customers");
  assert.ok(perCity.filter((n) => n === 1).length >= 5, "no several cities with one customer");
});

test("tracker: counts, and every id points at something", () => {
  common(tracker);
  const { tasks, people, projects, settings } = tracker;
  const comments = tasks.flatMap((t) => t.comments);
  assert.equal(tasks.length, 60);
  assert.deepEqual(projects.map((p) => p.name), ["East wing", "Sports hall", "Grounds"]);
  unique(projects, "projects");
  unique(tasks, "tasks");
  unique(comments, "comments");
  assert.deepEqual(Object.values(settings).map((v) => typeof v), ["boolean", "boolean", "boolean"]);
  for (const t of tasks) {
    assert.deepEqual(Object.keys(t), ["id", "projectId", "title", "ownerId", "due", "priority", "stage", "description", "comments"], t.id);
    assert.ok(t.title && typeof t.description === "string", t.id);
    assert.ok(ids(projects).has(t.projectId), t.title);
    assert.ok(t.ownerId === null || ids(people).has(t.ownerId), t.title);
    assert.ok(t.due === null || real(t.due), t.title);
    assert.ok(["urgent", "high", "medium", "low", "none"].includes(t.priority), t.title);
    assert.ok(["todo", "doing", "done"].includes(t.stage), t.title);
    for (const m of t.comments) {
      assert.ok(ids(people).has(m.authorId) && m.text, t.title);
      assert.ok(real(m.at.slice(0, 10)) && /T([01]\d|2[0-3]):[0-5]\d$/.test(m.at) && m.at.slice(0, 10) <= TODAY, t.title);
    }
    const times = t.comments.map((m) => m.at);
    assert.deepEqual(times, [...times].sort(), `${t.title}: comments are not oldest first`);
  }
});

test("tracker: the hard cases", () => {
  const { tasks, projects, signedInId } = tracker;
  const open = tasks.filter((t) => t.stage !== "done");
  some(open, (t) => t.ownerId === null, "open task nobody owns");
  some(open, (t) => t.due === null, "open task without a due date");
  some(open, (t) => t.priority === "none", "open task without a priority");
  some(tasks, (t) => t.title.length >= 100, "title of two lines");
  some(tasks, (t) => /^#+ /m.test(t.description) && /^(- |\d\. )/m.test(t.description) && /\[[^\]]+\]\(https:/.test(t.description), "description with headings, a list and a link");
  some(tasks, (t) => t.description === "", "task without a description");
  some(tasks, (t) => t.comments.length === 0, "task without comments");
  some(tasks, (t) => t.comments.length >= 10, "task with many comments");
  assert.deepEqual(values(tasks, "priority"), ["high", "low", "medium", "none", "urgent"]);

  for (const project of projects) {
    const here = tasks.filter((t) => t.projectId === project.id);
    assert.deepEqual(values(here, "stage"), ["doing", "done", "todo"], `${project.name}: a stage is missing`);
    some(here, (t) => t.stage !== "done" && t.due !== null && t.due < TODAY, `late task in ${project.name}`);
  }

  // How far each project has got. Three shares that are alike would let a build show the wrong one unnoticed.
  const shares = projects.map((p) => {
    const here = tasks.filter((t) => t.projectId === p.id);
    return here.filter((t) => t.stage === "done").length / here.length;
  });
  for (const [i, share] of shares.entries()) for (const other of shares.slice(i + 1)) assert.ok(Math.abs(share - other) >= 0.08, "two projects have got about as far as each other");
  some(tasks, (t) => t.stage === "done" && t.due === null, "done task without a due date");

  // The three groups of "My work". The week of the fixed day is Monday 11 to Sunday 17 January.
  const mine = open.filter((t) => t.ownerId === signedInId && t.due !== null);
  some(mine, (t) => t.due < TODAY, "late task of Robin's");
  some(mine, (t) => t.due >= TODAY && t.due <= "2027-01-17", "task of Robin's due this week");
  some(mine, (t) => t.due > "2027-01-17", "later task of Robin's");
});
