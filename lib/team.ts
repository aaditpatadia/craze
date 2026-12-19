/** The founding team, shown on the About and Investors pages and in structured data for search engines. */
export type Founder = {
  name: string;
  initials: string;
  role: string;
  focus: string;
  line: string;
  /** Optional: shown as a button only when given. */
  email?: string;
  linkedin: string;
};

export const FOUNDERS: Founder[] = [
  {
    name: "Aadit Patadia",
    initials: "AP",
    role: "Co-founder",
    focus: "Sourcing, suppliers and product",
    line: "Aadit finds the makers, holds them to the build sheet and decides which parts Timule takes on next. The person a buyer calls when a part has to be right.",
    email: "aaditpatadia@gmail.com",
    linkedin: "https://www.linkedin.com/in/aaditpatadia/",
  },
  {
    name: "Kashish Shah",
    initials: "KS",
    role: "Co-founder",
    focus: "Brand, design and how Timule is seen",
    line: "Kashish shapes how Timule looks and reads, from the blueprint every document is printed on to the way a spec sheet explains a part. The reason our engineering paperwork is clear enough to trust at a glance.",
    email: "kashishshah.sh@gmail.com",
    linkedin: "https://www.linkedin.com/in/kashish-shah-graphic-designer/",
  },
  {
    name: "Kush Modi",
    initials: "KM",
    role: "Co-founder and CTO",
    focus: "Technology, platform and engineering tools",
    line: "Kush leads Timule's technology: the catalogue, the supplier portal, the test records and the free tools engineers use to size and check their parts. The reason every code, sheet and test result can be looked up in seconds.",
    email: "kushmodi.0505@gmail.com",
    linkedin: "https://www.linkedin.com/in/kush-modi-647b73372/",
  },
];
