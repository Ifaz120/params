// Product tour content. One tour per page; the wording lives here so it is
// easy to edit. Each step points at an element marked in the page with
// `data-tour="<target>"`. A step whose element is not on screen (for example
// the day picker in "All time", or the category card when there is nothing
// to show) is skipped automatically, so tours never point at empty space.
//
// The names must match the list on the server:
// params-server/src/validation/tourSchema.js

export type TourName =
  | "home"
  | "study"
  | "tasks"
  | "balance"
  | "calendar"
  | "work";

export type TourStep = {
  /**
   * The value of the `data-tour` attribute on the element to point at.
   * Leave it out for a centred message with nothing highlighted (a welcome).
   */
  target?: string;
  title: string;
  description: string;
  /** Preferred side of the element for the popup; it flips if there is no room. */
  side?: "top" | "right" | "bottom" | "left";
};

export type TourDefinition = {
  /** Shown in the button's label, e.g. "Take a tour of Balance". */
  label: string;
  steps: TourStep[];
};

export const TOURS: Partial<Record<TourName, TourDefinition>> = {
  home: {
    label: "Home",
    steps: [
      {
        title: "Welcome to Params",
        description:
          "This is Home, your day at a glance. Here is a quick look around, about 30 seconds. You can skip at any time.",
      },
      {
        target: "home-next",
        title: "Next up",
        description:
          "Your next class, shift or event today, with a countdown. Tap it to open your calendar.",
        side: "bottom",
      },
      {
        target: "home-stats",
        title: "Today in numbers",
        description:
          "Pending tasks, study sessions and shifts for today. Tap one to open that page.",
        side: "bottom",
      },
      {
        target: "home-today",
        title: "Today's schedule",
        description:
          "Everything planned for today in one list: classes, shifts, tasks and events.",
        side: "top",
      },
      {
        target: "home-balance",
        title: "Your money",
        description:
          "Your balance and your latest activity. Tap Details to see the full history.",
        side: "top",
      },
      {
        target: "home-add",
        title: "Add things quickly",
        description:
          "Shortcuts to add a transaction, task, shift or event without looking for the right page first.",
        side: "top",
      },
      {
        target: "nav-tabbar",
        title: "Moving around",
        description:
          "Switch between Home, Tasks, Study and Balance here. Tap More for Calendar, Work, Settings and Help.",
        side: "top",
      },
      {
        target: "nav-sidebar",
        title: "Moving around",
        description:
          "Use this menu to switch between areas. Settings and Help are further down.",
        side: "right",
      },
    ],
  },

  tasks: {
    label: "Tasks",
    steps: [
      {
        target: "tasks-summary",
        title: "What is left to do",
        description:
          "How many tasks are left, how much you have finished, and how many are overdue.",
        side: "bottom",
      },
      {
        target: "tasks-add",
        title: "Add a task",
        description:
          "Write down what you need to do. You can add a deadline, a priority and a category.",
        side: "bottom",
      },
      {
        target: "tasks-filter",
        title: "Find tasks",
        description:
          "Show only to do, overdue or done tasks, narrow by category or priority, or search by title.",
        side: "top",
      },
      {
        target: "tasks-row",
        title: "Work through your list",
        description:
          "Tap the circle to mark a task done (you can undo it right after). Tap the text to edit it. Overdue tasks come first.",
        side: "top",
      },
    ],
  },

  study: {
    label: "Study",
    steps: [
      {
        target: "study-tabs",
        title: "Four sections",
        description:
          "Home is your study day. Courses, Routine and Assignments are where you add things. A good order: Courses first, then your weekly Routine, then Assignments.",
        side: "bottom",
      },
      {
        target: "study-summary",
        title: "Assignments at a glance",
        description:
          "How many assignments are left, how many are overdue, and how many classes you have today.",
        side: "bottom",
      },
      {
        target: "study-add",
        title: "Add an assignment",
        description:
          "Add homework or a deadline. You can link it to one of your courses.",
        side: "bottom",
      },
      {
        target: "study-classes",
        title: "Today's classes",
        description:
          "Your classes come from your Academic Routine. Add them in the Routine section and they appear here and on Home.",
        side: "top",
      },
    ],
  },

  balance: {
    label: "Balance",
    steps: [
      {
        target: "balance-summary",
        title: "Your money at a glance",
        description:
          "This card shows what came in, what went out and what is left for the period you pick. Your overall balance is at the bottom.",
        side: "bottom",
      },
      {
        target: "balance-add",
        title: "Add money in or out",
        description:
          "Tap one of these to record income or an expense. Money from paid Work shifts shows up here by itself, so you don't add it twice.",
        side: "bottom",
      },
      {
        target: "balance-owed",
        title: "Owed to you",
        description:
          "Shifts you finished but haven't been paid for yet. They are not in your balance. On payday, tap Review and mark as paid, pick the weeks it covers, and confirm the amounts.",
        side: "top",
      },
      {
        target: "balance-period",
        title: "Look at any week or month",
        description:
          "Switch between Week, Month and All time, and use the arrows to go back. The card above follows what you choose.",
        side: "top",
      },
      {
        target: "balance-days",
        title: "Tap a day",
        description:
          "Tap a day to see only that day's entries. Tap it again to see the whole period.",
        side: "top",
      },
      {
        target: "balance-filter",
        title: "Find an entry",
        description:
          "Filter by income or expenses, or search by category or note.",
        side: "top",
      },
      {
        target: "balance-categories",
        title: "Where it went",
        description:
          "See which categories your spending went to in this period.",
        side: "top",
      },
    ],
  },

  calendar: {
    label: "Calendar",
    steps: [
      {
        target: "calendar-filter",
        title: "Choose what to see",
        description:
          "Show everything, or only Study, Work, Tasks or Personal items.",
        side: "bottom",
      },
      {
        target: "calendar-month",
        title: "Your month",
        description:
          "Dots mark days that have something on. Tap a day to see it, and use the arrows to change month. The Today button brings you back.",
        side: "bottom",
      },
      {
        target: "calendar-day",
        title: "The day you picked",
        description:
          "This shows the day you tapped and how many things are planned for it. The list is just below.",
        side: "top",
      },
      {
        target: "calendar-add",
        title: "Add an event",
        description:
          "Add your own events here. Classes, shifts and tasks show up on the calendar by themselves; open one to see it, and change it on its own page.",
        side: "top",
      },
    ],
  },

  work: {
    label: "Work",
    steps: [
      {
        target: "work-summary",
        title: "Your earnings",
        description:
          "What you have earned from completed shifts, the hours worked, and what is still to come from upcoming shifts.",
        side: "bottom",
      },
      {
        target: "work-add",
        title: "Add a shift",
        description:
          "Enter the title, date, hours and hourly rate. The expected earnings are worked out for you.",
        side: "bottom",
      },
      {
        target: "work-filter",
        title: "Find a shift",
        description:
          "Show upcoming or completed shifts, or search by title or note.",
        side: "top",
      },
      {
        target: "work-shift",
        title: "Complete a shift",
        description:
          "After you have worked a shift, tap Complete shift and say whether you have been paid. Paid: the earnings go straight into Balance. Not yet: they wait in Balance under Owed to you until payday. Tapped by mistake? Reopen the shift.",
        side: "top",
      },
    ],
  },
};
