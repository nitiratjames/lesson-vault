export type SearchMode = "keyword" | "semantic" | "hybrid";

export type SearchResult = {
  slug: string;
  title: string;
  tags: string[];
  snippet: string;
  score: number;
  source?: "keyword" | "semantic" | "both";
};

export type SearchResponse = {
  query: string;
  mode: SearchMode;
  results: SearchResult[];
  capabilities: {
    keyword: boolean;
    semantic: boolean;
  };
  ms: number;
};
