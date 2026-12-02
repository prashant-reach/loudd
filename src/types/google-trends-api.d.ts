declare module "google-trends-api" {
  interface DailyTrendsOptions {
    geo: string;
    trendDate?: Date;
  }
  interface RelatedQueriesOptions {
    keyword: string;
    geo?: string;
    startTime?: Date;
    endTime?: Date;
    category?: number;
    hl?: string;
  }
  interface InterestOverTimeOptions {
    keyword: string | string[];
    geo?: string;
    startTime?: Date;
    endTime?: Date;
  }
  const api: {
    dailyTrends(options: DailyTrendsOptions): Promise<string>;
    relatedQueries(options: RelatedQueriesOptions): Promise<string>;
    relatedTopics(options: RelatedQueriesOptions): Promise<string>;
    interestOverTime(options: InterestOverTimeOptions): Promise<string>;
  };
  export default api;
}
