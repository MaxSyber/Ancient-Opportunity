export const sections = [
  { path: "/", label: "Archaeology Jobs", indexable: true },
  {
    path: "/field-schools",
    label: "Archaeology Field Schools",
    description: "Explore archaeology field schools and compare program dates, locations, costs, field methods and application deadlines.",
    indexable: true,
  },
  {
    path: "/conferences",
    label: "Archaeology Conferences",
    description: "Find upcoming archaeology conferences and annual meetings, with dates, locations and links to official event websites.",
    indexable: true,
  },
  {
    path: "/creators",
    label: "Archaeology Creators",
    description: "Discover archaeology educators, field archaeologists, museums and labs sharing their work on social media and podcasts.",
    indexable: true,
  },
  {
    path: "/field-equipment",
    label: "Archaeology Field Equipment Stores",
    description: "A directory of archaeological field equipment, excavation tools and screen suppliers is coming soon.",
    indexable: false,
  },
];

export function findSection(path) {
  return sections.find(section => section.path === path);
}
