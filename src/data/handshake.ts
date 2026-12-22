import type { LevelId, Question } from '../types'

export const LEVELS: { id: LevelId; name: string; points: number }[] = [
  { id: 'wave', name: 'Wave', points: 20 },
  { id: 'bump', name: 'Fist bump', points: 40 },
  { id: 'grip', name: 'Firm grip', points: 60 },
  { id: 'dap', name: 'Dap', points: 80 },
  { id: 'secret', name: 'Secret handshake', points: 100 },
]

/**
 * Stand-in for the company's answer key. In a real version the company would
 * supply example answers per level and a model would place anything unlisted.
 */
export const questions: Question[] = [
  {
    prompt: 'Name something that slows down a web page.',
    answers: {
      wave: ['ads', 'wifi', 'internet', 'slow internet', 'bad wifi', 'connection', 'old computer', 'server', 'traffic', 'popups', 'distance', 'network', 'bandwidth'],
      bump: ['images', 'big images', 'large images', 'videos', 'video', 'javascript', 'js', 'css', 'fonts', 'animations', 'scripts', 'files', 'plugins', 'redirects', 'html', 'gifs', 'cookies', 'code'],
      grip: ['caching', 'no cache', 'no caching', 'cache', 'cache miss', 'bundle size', 'large bundle', 'compression', 'no compression', 'latency', 'trackers', 'third party scripts', 'no cdn', 'cdn', 'database', 'slow query', 'database query', 'api calls', 'dns', 'unused css', 'unused javascript', 'polling', 'memory leak', 'lazy loading', 'rerenders'],
      dap: ['render blocking', 'render blocking scripts', 'render blocking css', 'main thread', 'blocking scripts', 'long tasks', 'hydration', 'cold start', 'tree shaking', 'code splitting', 'reflow', 'reflows', 'dom size', 'large dom', 'web fonts', 'tls handshake', 'round trips', 'missing index', 'parsing', 'event loop'],
      secret: ['waterfall', 'request waterfall', 'request chain', 'n+1', 'n+1 query', 'n+1 queries', 'layout thrashing', 'head of line blocking', 'tcp slow start', 'critical path', 'critical rendering path', 'forced reflow', 'forced layout', 'cache stampede'],
    },
  },
  {
    prompt: 'Name something you check before shipping code.',
    answers: {
      wave: ['typos', 'spelling', 'bugs', 'errors', 'it works', 'it runs', 'comments', 'names', 'syntax', 'console logs', 'formatting', 'design'],
      bump: ['tests', 'unit tests', 'testing', 'code review', 'review', 'lint', 'linter', 'linting', 'build', 'merge conflicts', 'types', 'mobile', 'phone', 'browsers', 'requirements', 'edge cases', 'readability', 'diff', 'documentation', 'docs'],
      grip: ['ci', 'staging', 'logs', 'logging', 'security', 'secrets', 'api keys', 'performance', 'accessibility', 'dependencies', 'environment variables', 'env vars', 'integration tests', 'error handling', 'permissions', 'coverage', 'test coverage', 'regressions', 'load time', 'null values'],
      dap: ['rollback', 'rollback plan', 'feature flag', 'feature flags', 'monitoring', 'alerts', 'migration', 'migrations', 'database migration', 'metrics', 'dashboards', 'load test', 'canary', 'rate limits', 'timeouts', 'race condition', 'race conditions', 'race', 'on call'],
      secret: ['backward compatibility', 'backwards compatibility', 'backwards compatible', 'blast radius', 'idempotency', 'deploy order', 'reversible migration', 'api contract', 'version skew', 'schema compatibility', 'error budget', 'kill switch', 'table locks', 'lock contention'],
    },
  },
  {
    prompt: 'Name something that can break an API call.',
    answers: {
      wave: ['wifi', 'internet', 'no internet', 'typo', 'typos', 'server', 'server down', 'bug', 'connection', 'crash', 'network', 'offline', 'outage', 'power'],
      bump: ['wrong url', 'bad url', 'url', '404', '500', 'bad request', 'json', 'bad json', 'invalid json', 'parameters', 'missing parameter', 'headers', 'body', 'method', 'wrong method', 'null', 'login', 'password', 'wrong type', 'bad input', 'syntax'],
      grip: ['timeout', 'timeouts', 'cors', 'auth', 'authentication', 'authorization', 'api key', 'token', 'expired token', 'expired key', 'permissions', '401', '403', 'firewall', 'dns', 'ssl', 'certificate', 'payload size', 'encoding', 'validation', 'proxy', 'latency'],
      dap: ['rate limit', 'rate limits', 'rate limiting', '429', 'throttling', 'versioning', 'breaking change', 'schema change', 'deprecation', 'pagination', 'race condition', 'race conditions', 'expired certificate', 'clock skew', 'connection pool', 'cold start', 'retries', 'load balancer', 'deadlock', 'content type'],
      secret: ['idempotency', 'no idempotency', 'duplicate requests', 'retry storm', 'thundering herd', 'partial failure', 'cascading failure', 'backpressure', 'circuit breaker', 'connection pool exhaustion', 'pool exhaustion', 'stale dns', 'preflight', 'cors preflight', 'eventual consistency', 'replication lag'],
    },
  },
]
