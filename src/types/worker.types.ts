import type { DecompositionMethod, LUDecompositionResult } from "@/lib/math/lu-types";

export type WorkerRequest =
  | {
      type: "DECOMPOSE";
      requestId: string;
      method: DecompositionMethod;
      n: number;
      data: Float64Array;
      recordHistory: boolean;
      recordCheckpoints: boolean;
      runVerification: boolean;
    };

export type WorkerResponse =
  | {
      type: "PROGRESS";
      requestId: string;
      phase: "decompose" | "verify";
      percent: number;
      stage?: number;
      totalStages?: number;
    }
  | {
      type: "RESULT";
      requestId: string;
      result: LUDecompositionResult;
      verification: import("@/lib/math/verification").VerificationResult | null;
    }
  | {
      type: "ERROR";
      requestId: string;
      message: string;
    };
