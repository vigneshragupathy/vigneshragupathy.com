export const THEMES = {
  editorial: { label: 'Editorial', blurb: 'Cream paper, serif type, drop caps. Magazine / book feel.' },
  paper:     { label: 'Paper',     blurb: 'Minimal, system font, indigo accent. Closest to current PaperMod.' },
  terminal:  { label: 'Terminal',  blurb: 'Dark only, monospace, green accent. Sysadmin / devops vibe.' },
  brutal:    { label: 'Brutal',    blurb: 'Thick black borders, hard shadows, yellow highlights. Loud.' },
  notebook:  { label: 'Notebook',  blurb: 'Grid paper, purple accent, ink outlines, pill shapes. Playful.' },
} as const;
export type Theme = keyof typeof THEMES;
export const THEME_IDS = Object.keys(THEMES) as Theme[];
