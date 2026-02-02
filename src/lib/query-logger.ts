export interface QueryLog {
  operation: string;
  collection: string;
  query: Record<string, unknown>;
  executionTime?: number;
  timestamp: number;
}

export class QueryLogger {
  private queries: QueryLog[] = [];

  log(
    operation: string,
    collection: string,
    query: Record<string, unknown> = {},
    executionTime?: number
  ): void {
    this.queries.push({
      operation,
      collection,
      query,
      executionTime,
      timestamp: Date.now(),
    });
  }

  getQueries(): QueryLog[] {
    return [...this.queries];
  }

  clear(): void {
    this.queries = [];
  }
}

export const createQueryLogger = (): QueryLogger => {
  return new QueryLogger();
};
