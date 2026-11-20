// Text for the Help page. Edit the wording here; the layout is in page.tsx.
// Keep it true to what the app does today (see docs/roadmap.md, Known gaps).

export const quickStart = [
  {
    title: "Set up your profile",
    body: "Open Settings and add your name, country, currency and timezone. You can skip this and come back later.",
  },
  {
    title: "Add your courses and routine",
    body: "In Study, add your courses, then your weekly routine so Home and Calendar can show what is next.",
  },
  {
    title: "Add tasks, shifts and money",
    body: "Use the shortcuts on Home to add a task, a shift, an event or a transaction in a couple of taps.",
  },
];

export type Guide = {
  id: string;
  title: string;
  summary: string;
  href: string;
  tips: string[];
};

export const guides: Guide[] = [
  {
    id: "home",
    title: "Home",
    summary: "Your day at a glance.",
    href: "/home",
    tips: [
      "“Next up” shows what is happening now or starts soon.",
      "Today's schedule combines classes, shifts, tasks and events.",
      "The four shortcuts open the add form for a transaction, task, shift or event.",
    ],
  },
  {
    id: "study",
    title: "Study",
    summary: "Courses, assignments and your weekly routine.",
    href: "/study",
    tips: [
      "Courses hold your classes. Tap a course to edit it.",
      "Assignments: tap the circle to mark one done (an Undo button appears), tap the text to edit.",
      "Routine: pick a day in the strip to see or change its entries. Use the Academic and Personal toggle to switch routines.",
      "“Change one date” overrides your weekly routine for a single day. Choose “Go back to weekly routine” to remove the change.",
    ],
  },
  {
    id: "tasks",
    title: "Tasks",
    summary: "Personal tasks and things you need to finish.",
    href: "/tasks",
    tips: [
      "Add a title and, if you want, a deadline, category and priority.",
      "Tap the circle to complete a task. Tap it again to move it back to To do.",
      "Overdue tasks get their own section at the top.",
      "Filter by status, category or priority, or search by title.",
    ],
  },
  {
    id: "balance",
    title: "Balance",
    summary: "Income and expenses, with your running balance.",
    href: "/balance",
    tips: [
      "Your balance is all income minus all expenses.",
      "Add income or an expense with an amount, a category and a date.",
      "Money from a completed Work shift appears as “From Work”. It cannot be deleted here. Reopen or delete the shift in Work instead.",
    ],
  },
  {
    id: "calendar",
    title: "Calendar",
    summary: "Everything with a date, in one month view.",
    href: "/calendar",
    tips: [
      "Dots show what is on each day: green for study, blue for work, amber for tasks, and your own colours for events.",
      "Tap a day to see its agenda. Tap an item for details.",
      "You can edit and delete your own events here. Shifts, tasks and classes are managed in Work, Tasks and Study; the details window links there.",
    ],
  },
  {
    id: "work",
    title: "Work",
    summary: "Shifts, hours and earnings.",
    href: "/work",
    tips: [
      "Add a shift with its date, hours and hourly rate. It starts as upcoming.",
      "Choose “Complete shift” when the work is done. The earnings are added to your Balance as income.",
      "“Reopen” takes a completed shift back to upcoming and removes its income. Deleting a completed shift removes the income too.",
    ],
  },
  {
    id: "settings",
    title: "Settings",
    summary: "Your profile, region, theme and account.",
    href: "/settings",
    tips: [
      "Change your name and whether to show your Google photo or your initials.",
      "Light, dark or system theme is remembered on this device only.",
      "Download your data, log out of every device, or delete your account.",
    ],
  },
];

export type Qa = { q: string; a: string[] };

export const fixes: Qa[] = [
  {
    q: "The first page takes a long time to load",
    a: [
      "Params runs on free hosting that goes to sleep after about 15 minutes without use. The first request can take up to a minute while it wakes up.",
      "You will see a “Params is waking up” message. Wait for it: the page opens by itself, and you stay signed in. After that, the app is fast again.",
    ],
  },
  {
    q: "I signed in, but I keep being sent back to the sign-in page",
    a: [
      "Some browsers, mostly Safari on iPhone, can block the cookie that keeps you signed in.",
      "Try turning off “Prevent Cross-Site Tracking” in Safari's privacy settings, or use another browser such as Chrome.",
    ],
  },
  {
    q: "Google sign-in does not recognise my account",
    a: [
      "Sign in with the same Google account as the email on your Params account.",
      "Password sign-in is switched off. Older password accounts are connected to Google the first time you sign in with it.",
    ],
  },
  {
    q: "I see “too many requests”",
    a: [
      "Params limits how fast requests can be sent, to protect everyone's data. Wait about 15 minutes and try again.",
    ],
  },
  {
    q: "Money from a shift is missing from Balance",
    a: [
      "Only completed shifts add money. Check that the shift is under Completed in Work, then reopen Balance.",
      "If you reopened the shift, its income was removed on purpose.",
    ],
  },
  {
    q: "I cannot delete a transaction",
    a: [
      "Transactions marked “From Work” come from a completed shift. Reopen or delete that shift in Work and the income goes with it.",
    ],
  },
  {
    q: "I cannot edit something in Calendar",
    a: [
      "Calendar shows shifts, tasks and classes next to your own events, but only your own events can be edited there. Open the item's own page (the details window has a link).",
    ],
  },
  {
    q: "Amounts show the wrong currency, or today looks wrong",
    a: [
      "Open Settings, then Region, and check your country, currency and timezone. Every page uses them as soon as you save. Until you choose a currency, amounts show as BDT.",
      "Changing the currency only changes the label: nothing is ever converted. Your timezone decides what counts as today (for Today, overdue and Next up). Times you type on an event or class stay exactly as you typed them.",
    ],
  },
];

export const faqs: Qa[] = [
  {
    q: "Can other people see my data?",
    a: [
      "No. Everyone signs in with their own Google account and only sees their own courses, tasks, money, shifts and events.",
    ],
  },
  {
    q: "How do I get a copy of my data?",
    a: [
      "Go to Settings, then “Your data and security”, then Download. You get a JSON file with everything you have saved.",
    ],
  },
  {
    q: "How do I delete my account?",
    a: [
      "Go to Settings and choose “Delete my account”. You will be asked to type your email to confirm.",
      "This permanently deletes your profile and everything in it. It cannot be undone, so download your data first if you want a copy.",
    ],
  },
  {
    q: "What does “Log out of all devices” do?",
    a: [
      "It ends your session everywhere, including this device. Use it if you signed in on a shared or lost device. You will sign in with Google again.",
    ],
  },
  {
    q: "How do I see a page tour again?",
    a: [
      "Tap the “?” button next to the page title, or choose a page under Tours on this page.",
      "A tour starts by itself only the first time you open a page. If you chose “Don't show tours again”, none start by themselves, but the “?” buttons still work.",
    ],
  },
  {
    q: "Can I sign in with an email and password?",
    a: ["Not at the moment. Params uses Google sign-in only."],
  },
  {
    q: "Does Params work offline?",
    a: ["Not yet. You need an internet connection to load and save your data."],
  },
];

// The short guided tour of each page. "?tour=1" makes the page start it.
export const tours = [
  { id: "home", label: "Home", href: "/home?tour=1" },
  { id: "tasks", label: "Tasks", href: "/tasks?tour=1" },
  { id: "study", label: "Study", href: "/study?tour=1" },
  { id: "balance", label: "Balance", href: "/balance?tour=1" },
  { id: "calendar", label: "Calendar", href: "/calendar?tour=1" },
  { id: "work", label: "Work", href: "/work?tour=1" },
];

// Jump links shown in the top card.
export const sections = [
  { id: "start", label: "Get started" },
  { id: "guides", label: "Guides" },
  { id: "tours", label: "Tours" },
  { id: "fixes", label: "Fixes" },
  { id: "faq", label: "Questions" },
  { id: "contact", label: "Contact" },
];
