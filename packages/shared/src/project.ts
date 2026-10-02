export interface Project {
  name: string;
  description: string | null;
  url: string;
  homepageUrl: string | null;
  primaryLanguage: string | null;
  topics: string[];
  stars: number;
  /** ISO 8601 timestamp of the last repository update. */
  updatedAt: string;
}

export interface ProjectsResponse {
  projects: Project[];
}
