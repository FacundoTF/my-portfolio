export interface Project {
  name: string;
  description: string | null;
  url: string;
  homepageUrl: string | null;
  /** Ordered by amount of code, largest first. */
  languages: string[];
  topics: string[];
  stars: number;
  /** ISO 8601 timestamp of the last repository update. */
  updatedAt: string;
}

export interface ProjectsResponse {
  projects: Project[];
}
