/* All text on the site lives here. Edit inside the quotes. "\n" starts a new line in headings.
   Leave a link empty ("") to hide its button. */
window.CONFIG = {
  name: "Jegan Jayachandran",
  firstName: "Jegan",
  lastName: "Jayachandran",
  greeting: "Hi, I'm",
  role: "Full Stack Developer",
  status: "Open to senior full stack and DevOps roles",
  scrollHint: "Scroll to begin",
  nav: { home: "Home", about: "About", work: "Work", skills: "Skills", resume: "Resume", contact: "Contact" },
  menu: { open: "Menu", close: "Close" },
  skipLink: "Skip to content",

  about: {
    eyebrow: "About",
    title: "From the plant floor to the cloud.",
    paragraphs: [
      "I build .NET systems that run industrial HMIs, move enterprise platforms forward and deploy to AWS and Azure.",
      "I work end to end: data model, API, interface, pipeline and the documentation a team needs to own it."
    ],
    stats: [
      { value: "16+", label: "Years in engineering" },
      { value: "19", label: "Projects delivered" },
      { value: "250+", label: "People trained" }
    ]
  },

  work: {
    eyebrow: "Work",
    title: "Systems with real constraints.",
    projects: [
      { title: "Agbami HMI", client: "Halliburton · Oil & gas", tech: ["WPF", ".NET Core", "SQL Server"],
        copy: "An HMI reading downhole, subsea and alarm data on a timed background thread, with a JSON fallback when the database is unreachable." },
      { title: "PO Requisition", client: "Parker Hannifin · Manufacturing", tech: [".NET Core", "Azure", "SSIS"],
        copy: "Re-engineered a Lotus Notes application as a .NET Core web app, migrated its data and fed the legacy IBM system." },
      { title: "Clinical Trial Management", client: "Vidya Health · Healthcare", tech: ["AWS Lambda", "Aurora", "Terraform"],
        copy: "S3 uploads and API Gateway calls drive Lambda functions, with Terraform creating new environments." }
    ]
  },

  skills: {
    eyebrow: "Skills",
    title: "Four layers.\nOne engineer.",
    groups: [
      { label: "Interface", items: ["Angular", "React", "TypeScript", "WPF / XAML"] },
      { label: "API", items: [".NET Core", "C#", "Web API", "FastAPI"] },
      { label: "Cloud & DevOps", items: ["AWS", "Azure", "Terraform", "CI/CD"] },
      { label: "Data", items: ["SQL Server", "Aurora", "MySQL", "SSIS"] }
    ]
  },

  resume: {
    eyebrow: "Resume",
    role: "Full Stack DevOps Engineer · 16+ years",
    experienceTitle: "Experience",
    experience: [
      { title: "Sr. Full Stack Developer", text: "Urban Ladder · ERP inventory (FastAPI, React)" },
      { title: "Sr. Full Stack .NET Developer", text: "Halliburton · NCT and Agbami HMI (.NET Core, WPF)" },
      { title: "Sr. Full Stack .NET Developer", text: "Arch Re, Parker Hannifin, Vidya Health, BMW" }
    ],
    educationTitle: "Education",
    education: { title: "B.E. Computer Science and Engineering", text: "Sree Sowdambika College of Engineering · 2010" },
    button: "Download resume",
    file: "media/Jegan-Jayachandran-Resume.docx"
  },

  contact: {
    eyebrow: "Contact",
    title: "Let's build\nsomething\ntogether.",
    copy: "Open to senior full stack and DevOps roles, and contract work.",
    email: "",
    links: [
      { label: "LinkedIn", url: "https://in.linkedin.com/in/jegan-jayachandran" },
      { label: "GitHub", url: "" }
    ],
    footer: "© 2026 Jegan Jayachandran"
  },

  filmDesktop: "media/film.mp4",
  filmMobile: "media/film_mobile.mp4"
};
