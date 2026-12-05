/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as applications from "../applications.js";
import type * as crons from "../crons.js";
import type * as githubActions from "../githubActions.js";
import type * as http from "../http.js";
import type * as interviewCoachActions from "../interviewCoachActions.js";
import type * as interviewPrepActions from "../interviewPrepActions.js";
import type * as interviewPrepSessions from "../interviewPrepSessions.js";
import type * as interviewScripts from "../interviewScripts.js";
import type * as jobActions from "../jobActions.js";
import type * as jobs from "../jobs.js";
import type * as lib_credits from "../lib/credits.js";
import type * as lib_gate from "../lib/gate.js";
import type * as lib_identity from "../lib/identity.js";
import type * as lib_jobAccess from "../lib/jobAccess.js";
import type * as lib_judge from "../lib/judge.js";
import type * as lib_limits from "../lib/limits.js";
import type * as lib_openai from "../lib/openai.js";
import type * as lib_rateLimits from "../lib/rateLimits.js";
import type * as lib_scoring from "../lib/scoring.js";
import type * as lib_shapes from "../lib/shapes.js";
import type * as lib_validators from "../lib/validators.js";
import type * as outcomes from "../outcomes.js";
import type * as resumeActions from "../resumeActions.js";
import type * as resumes from "../resumes.js";
import type * as security from "../security.js";
import type * as templates from "../templates.js";
import type * as usage from "../usage.js";
import type * as users from "../users.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  applications: typeof applications;
  crons: typeof crons;
  githubActions: typeof githubActions;
  http: typeof http;
  interviewCoachActions: typeof interviewCoachActions;
  interviewPrepActions: typeof interviewPrepActions;
  interviewPrepSessions: typeof interviewPrepSessions;
  interviewScripts: typeof interviewScripts;
  jobActions: typeof jobActions;
  jobs: typeof jobs;
  "lib/credits": typeof lib_credits;
  "lib/gate": typeof lib_gate;
  "lib/identity": typeof lib_identity;
  "lib/jobAccess": typeof lib_jobAccess;
  "lib/judge": typeof lib_judge;
  "lib/limits": typeof lib_limits;
  "lib/openai": typeof lib_openai;
  "lib/rateLimits": typeof lib_rateLimits;
  "lib/scoring": typeof lib_scoring;
  "lib/shapes": typeof lib_shapes;
  "lib/validators": typeof lib_validators;
  outcomes: typeof outcomes;
  resumeActions: typeof resumeActions;
  resumes: typeof resumes;
  security: typeof security;
  templates: typeof templates;
  usage: typeof usage;
  users: typeof users;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {
  rateLimiter: {
    lib: {
      checkRateLimit: FunctionReference<
        "query",
        "internal",
        {
          config:
            | {
                capacity?: number;
                kind: "token bucket";
                maxReserved?: number;
                period: number;
                rate: number;
                shards?: number;
                start?: null;
              }
            | {
                capacity?: number;
                kind: "fixed window";
                maxReserved?: number;
                period: number;
                rate: number;
                shards?: number;
                start?: number;
              };
          count?: number;
          key?: string;
          name: string;
          reserve?: boolean;
          throws?: boolean;
        },
        { ok: true; retryAfter?: number } | { ok: false; retryAfter: number }
      >;
      clearAll: FunctionReference<
        "mutation",
        "internal",
        { before?: number },
        null
      >;
      getServerTime: FunctionReference<"mutation", "internal", {}, number>;
      getValue: FunctionReference<
        "query",
        "internal",
        {
          config:
            | {
                capacity?: number;
                kind: "token bucket";
                maxReserved?: number;
                period: number;
                rate: number;
                shards?: number;
                start?: null;
              }
            | {
                capacity?: number;
                kind: "fixed window";
                maxReserved?: number;
                period: number;
                rate: number;
                shards?: number;
                start?: number;
              };
          key?: string;
          name: string;
          sampleShards?: number;
        },
        {
          config:
            | {
                capacity?: number;
                kind: "token bucket";
                maxReserved?: number;
                period: number;
                rate: number;
                shards?: number;
                start?: null;
              }
            | {
                capacity?: number;
                kind: "fixed window";
                maxReserved?: number;
                period: number;
                rate: number;
                shards?: number;
                start?: number;
              };
          shard: number;
          ts: number;
          value: number;
        }
      >;
      rateLimit: FunctionReference<
        "mutation",
        "internal",
        {
          config:
            | {
                capacity?: number;
                kind: "token bucket";
                maxReserved?: number;
                period: number;
                rate: number;
                shards?: number;
                start?: null;
              }
            | {
                capacity?: number;
                kind: "fixed window";
                maxReserved?: number;
                period: number;
                rate: number;
                shards?: number;
                start?: number;
              };
          count?: number;
          key?: string;
          name: string;
          reserve?: boolean;
          throws?: boolean;
        },
        { ok: true; retryAfter?: number } | { ok: false; retryAfter: number }
      >;
      resetRateLimit: FunctionReference<
        "mutation",
        "internal",
        { key?: string; name: string },
        null
      >;
    };
    time: {
      getServerTime: FunctionReference<"mutation", "internal", {}, number>;
    };
  };
};
